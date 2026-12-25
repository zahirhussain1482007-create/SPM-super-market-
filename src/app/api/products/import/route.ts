import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/server";
import { parseGoFrugalProductListExcel } from "@/lib/services/grn-excel";
import { importGoFrugalProducts } from "@/lib/services/product-import";

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an Excel (.xls or .xlsx) file." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const parsed = parseGoFrugalProductListExcel(buffer);

    if (parsed.errors.length > 0) {
      return NextResponse.json(
        { error: parsed.errors[0], details: parsed.errors },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();
    const summary = await importGoFrugalProducts(adminClient, parsed.rows, {
      makeEcommerceVisible: true,
    });

    await adminClient.from("activity_logs").insert({
      actor_id: auth.id,
      action: "PRODUCT_BULK_IMPORT",
      entity_type: "products",
      metadata: {
        file_name: file.name,
        total_parsed: summary.totalParsed,
        products_upserted: summary.productsUpserted,
        inventory_upserted: summary.inventoryUpserted,
      },
    });

    return NextResponse.json({
      message: `Imported ${summary.productsUpserted} products across ${summary.categoriesCreatedOrMatched} categories without images.`,
      skippedRows: parsed.skippedRows,
      ...summary,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to import Excel products",
      },
      { status: 500 }
    );
  }
}
