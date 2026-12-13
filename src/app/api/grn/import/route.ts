import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { parseAndValidateGrnExcel } from "@/lib/services/grn-excel";
import { fromPaise, toPaise } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const mode = (formData.get("mode") as string) || "preview"; // "preview" | "commit"
  const submitStatus =
    (formData.get("status") as string) === "SUBMITTED" ? "SUBMITTED" : "DRAFT";

  if (!file) {
    return NextResponse.json(
      { error: "Please attach an Excel (.xlsx) file." },
      { status: 400 }
    );
  }

  if (
    !file.name.toLowerCase().endsWith(".xlsx") &&
    !file.name.toLowerCase().endsWith(".xls")
  ) {
    return NextResponse.json(
      { error: "Only .xlsx or .xls Excel files are supported." },
      { status: 400 }
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json(
      { error: "File size exceeds 10 MB limit." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const fileHash = crypto.createHash("sha256").update(buffer).digest("hex");

  const parsed = parseAndValidateGrnExcel(buffer);
  const supabase = await createServerSupabaseClient();

  // Check duplicate file hash, GRN number, and supplier + invoice
  const duplicateErrors: string[] = [];

  const { data: existingHash } = await supabase
    .from("grns")
    .select("id, grn_number")
    .eq("file_hash", fileHash)
    .maybeSingle();

  if (existingHash) {
    duplicateErrors.push(
      `This exact Excel file was already imported as GRN ${existingHash.grn_number}.`
    );
  }

  let matchedSupplierId: string | null = null;
  if (parsed.header?.supplier_name) {
    const { data: supplier } = await supabase
      .from("suppliers")
      .select("id, name")
      .ilike("name", parsed.header.supplier_name)
      .maybeSingle();
    if (supplier) {
      matchedSupplierId = supplier.id;
    } else {
      duplicateErrors.push(
        `Supplier "${parsed.header.supplier_name}" was not found in Suppliers. Please create the supplier first.`
      );
    }
  }

  if (parsed.header?.grn_number) {
    const { data: existingGrn } = await supabase
      .from("grns")
      .select("id")
      .eq("grn_number", parsed.header.grn_number)
      .maybeSingle();
    if (existingGrn) {
      duplicateErrors.push(
        `GRN number "${parsed.header.grn_number}" already exists.`
      );
    }
  }

  if (matchedSupplierId && parsed.header?.supplier_invoice_number) {
    const { data: existingInv } = await supabase
      .from("grns")
      .select("id, grn_number")
      .eq("supplier_id", matchedSupplierId)
      .eq("supplier_invoice_number", parsed.header.supplier_invoice_number)
      .maybeSingle();
    if (existingInv) {
      duplicateErrors.push(
        `Supplier invoice "${parsed.header.supplier_invoice_number}" already exists under GRN ${existingInv.grn_number}.`
      );
    }
  }

  // Match products by barcode or SKU
  const barcodes = parsed.items.map((i) => i.barcode).filter(Boolean);
  const skus = parsed.items.map((i) => i.sku).filter(Boolean);

  const [{ data: byBarcode }, { data: bySku }] = await Promise.all([
    barcodes.length
      ? supabase
          .from("products")
          .select("id, name, barcode, sku")
          .in("barcode", barcodes)
      : Promise.resolve({ data: [] }),
    skus.length
      ? supabase.from("products").select("id, name, barcode, sku").in("sku", skus)
      : Promise.resolve({ data: [] }),
  ]);

  const barcodeMap = new Map(
    (byBarcode || []).map((p) => [p.barcode as string, p])
  );
  const skuMap = new Map((bySku || []).map((p) => [p.sku, p]));

  const enrichedItems = parsed.items.map((item) => {
    const prod =
      (item.barcode ? barcodeMap.get(item.barcode) : undefined) ||
      (item.sku ? skuMap.get(item.sku) : undefined);
    return {
      ...item,
      matchedProductId: prod?.id || null,
      matchedProductName: prod?.name || null,
    };
  });

  const unmappedCount = enrichedItems.filter((i) => !i.matchedProductId).length;
  const allErrors = [...parsed.headerErrors, ...duplicateErrors];

  if (mode === "preview") {
    return NextResponse.json({
      fileHash,
      fileName: file.name,
      header: parsed.header,
      matchedSupplierId,
      headerErrors: allErrors,
      items: enrichedItems,
      totalRows: parsed.totalRows,
      validRows: parsed.validRows,
      invalidRows: parsed.invalidRows,
      unmappedCount,
      canCommit:
        allErrors.length === 0 &&
        parsed.invalidRows === 0 &&
        parsed.validRows > 0 &&
        Boolean(matchedSupplierId),
    });
  }

  // Commit mode
  if (allErrors.length > 0 || parsed.invalidRows > 0 || !matchedSupplierId) {
    await supabase.from("grn_import_logs").insert({
      file_name: file.name,
      file_hash: fileHash,
      uploaded_by: auth.id,
      total_rows: parsed.totalRows,
      successful_rows: parsed.validRows,
      failed_rows: parsed.invalidRows,
      grn_number: parsed.header?.grn_number || null,
      import_status: "FAILED",
      error_summary: { headerErrors: allErrors, invalidRows: parsed.invalidRows },
    });

    return NextResponse.json(
      {
        error: "GRN Excel validation failed. Please fix errors and re-upload.",
        headerErrors: allErrors,
        items: enrichedItems,
      },
      { status: 422 }
    );
  }

  // Store original Excel file in private grn-documents bucket
  const storagePath = `imports/${new Date().toISOString().slice(0, 10)}/${fileHash.slice(0, 12)}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error: uploadError } = await supabase.storage
    .from("grn-documents")
    .upload(storagePath, buffer, {
      contentType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      upsert: false,
    });

  if (uploadError && !uploadError.message.includes("already exists")) {
    return NextResponse.json(
      { error: `Failed to store Excel file: ${uploadError.message}` },
      { status: 500 }
    );
  }

  // Calculate total_amount in integer paise
  const totalPaise = enrichedItems.reduce(
    (sum, item) => sum + toPaise(item.purchase_rate) * item.quantity_accepted,
    0
  );

  const { data: createdGrn, error: grnError } = await supabase
    .from("grns")
    .insert({
      grn_number: parsed.header!.grn_number,
      supplier_id: matchedSupplierId,
      supplier_invoice_number: parsed.header!.supplier_invoice_number,
      invoice_date: parsed.header!.invoice_date,
      received_date: parsed.header!.received_date,
      status: submitStatus,
      remarks: parsed.header!.remarks || null,
      total_amount: fromPaise(totalPaise),
      excel_file_path: storagePath,
      excel_file_name: file.name,
      file_hash: fileHash,
      created_by: auth.id,
      submitted_at: submitStatus === "SUBMITTED" ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (grnError || !createdGrn) {
    return NextResponse.json(
      { error: grnError?.message || "Failed to create GRN record." },
      { status: 500 }
    );
  }

  const itemPayload = enrichedItems.map((item) => ({
    grn_id: createdGrn.id,
    product_id: item.matchedProductId || null,
    barcode: item.barcode || null,
    sku: item.sku || null,
    product_name: item.product_name,
    category_name: item.category || null,
    unit: item.unit || null,
    quantity_received: item.quantity_received,
    quantity_accepted: item.quantity_accepted,
    quantity_rejected: item.quantity_rejected,
    purchase_rate: item.purchase_rate,
    mrp: item.mrp,
    selling_price: item.selling_price,
    gst_percentage: item.gst_percentage,
    batch_number: item.batch_number || null,
    expiry_date: item.expiry_date,
    remarks: item.remarks || null,
  }));

  const { error: itemsError } = await supabase
    .from("grn_items")
    .insert(itemPayload);

  if (itemsError) {
    return NextResponse.json(
      { error: `GRN created but items failed: ${itemsError.message}` },
      { status: 500 }
    );
  }

  await Promise.all([
    supabase.from("grn_import_logs").insert({
      file_name: file.name,
      storage_path: storagePath,
      file_hash: fileHash,
      uploaded_by: auth.id,
      total_rows: parsed.totalRows,
      successful_rows: parsed.validRows,
      failed_rows: 0,
      grn_id: createdGrn.id,
      grn_number: createdGrn.grn_number,
      import_status: "SUCCESS",
    }),
    supabase.from("grn_approvals").insert({
      grn_id: createdGrn.id,
      action: submitStatus === "SUBMITTED" ? "SUBMITTED" : "DRAFT_CREATED",
      from_status: null,
      to_status: submitStatus,
      reason: "Imported via Excel GRN template",
      actor_id: auth.id,
    }),
    supabase.from("activity_logs").insert({
      actor_id: auth.id,
      actor_role: auth.role,
      action: "GRN_EXCEL_IMPORTED",
      entity_type: "GRN",
      entity_id: createdGrn.id,
      metadata: {
        grn_number: createdGrn.grn_number,
        total_rows: parsed.totalRows,
        status: submitStatus,
      },
    }),
  ]);

  return NextResponse.json({
    success: true,
    grn: createdGrn,
    unmappedCount,
  });
}
