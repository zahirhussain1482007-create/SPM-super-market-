import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { fromPaise, toPaise } from "@/lib/utils";

const GrnItemSchema = z
  .object({
    product_id: z.string().uuid().nullable().optional(),
    barcode: z.string().optional().nullable(),
    sku: z.string().optional().nullable(),
    product_name: z.string().min(1),
    unit: z.string().optional().nullable(),
    quantity_received: z.number().int().nonnegative(),
    quantity_accepted: z.number().int().nonnegative(),
    quantity_rejected: z.number().int().nonnegative(),
    purchase_rate: z.number().nonnegative(),
    mrp: z.number().nonnegative(),
    selling_price: z.number().nonnegative(),
    gst_percentage: z.number().min(0).max(100).default(0),
    batch_number: z.string().optional().nullable(),
    expiry_date: z.string().optional().nullable(),
    remarks: z.string().optional().nullable(),
  })
  .refine(
    (item) =>
      item.quantity_received ===
      item.quantity_accepted + item.quantity_rejected,
    {
      message:
        "quantity_received must equal quantity_accepted + quantity_rejected",
    }
  );

const CreateGrnSchema = z.object({
  grn_number: z.string().min(2),
  supplier_id: z.string().uuid(),
  supplier_invoice_number: z.string().min(1),
  invoice_date: z.string().min(4),
  received_date: z.string().min(4),
  status: z.enum(["DRAFT", "SUBMITTED"]).default("DRAFT"),
  remarks: z.string().optional().nullable(),
  items: z.array(GrnItemSchema).min(1),
});

export async function GET() {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("grns")
    .select(
      `
      *,
      supplier:suppliers(id, name, code, gstin),
      grn_items(*)
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ grns: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = CreateGrnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const supabase = await createServerSupabaseClient();

  const totalPaise = payload.items.reduce(
    (sum, item) => sum + toPaise(item.purchase_rate) * item.quantity_accepted,
    0
  );

  const { data: grn, error: grnError } = await supabase
    .from("grns")
    .insert({
      grn_number: payload.grn_number.trim(),
      supplier_id: payload.supplier_id,
      supplier_invoice_number: payload.supplier_invoice_number.trim(),
      invoice_date: payload.invoice_date,
      received_date: payload.received_date,
      status: payload.status,
      remarks: payload.remarks || null,
      total_amount: fromPaise(totalPaise),
      created_by: auth.id,
      submitted_at:
        payload.status === "SUBMITTED" ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (grnError || !grn) {
    return NextResponse.json(
      { error: grnError?.message || "Failed to create GRN" },
      { status: 400 }
    );
  }

  const { error: itemsError } = await supabase.from("grn_items").insert(
    payload.items.map((item) => ({
      grn_id: grn.id,
      product_id: item.product_id || null,
      barcode: item.barcode || null,
      sku: item.sku || null,
      product_name: item.product_name,
      unit: item.unit || null,
      quantity_received: item.quantity_received,
      quantity_accepted: item.quantity_accepted,
      quantity_rejected: item.quantity_rejected,
      purchase_rate: item.purchase_rate,
      mrp: item.mrp,
      selling_price: item.selling_price,
      gst_percentage: item.gst_percentage,
      batch_number: item.batch_number || null,
      expiry_date: item.expiry_date || null,
      remarks: item.remarks || null,
    }))
  );

  if (itemsError) {
    return NextResponse.json({ error: itemsError.message }, { status: 500 });
  }

  await Promise.all([
    supabase.from("grn_approvals").insert({
      grn_id: grn.id,
      action: payload.status === "SUBMITTED" ? "SUBMITTED" : "DRAFT_CREATED",
      from_status: null,
      to_status: payload.status,
      reason: "Manual GRN entry",
      actor_id: auth.id,
    }),
    supabase.from("activity_logs").insert({
      actor_id: auth.id,
      actor_role: auth.role,
      action: "GRN_CREATED",
      entity_type: "GRN",
      entity_id: grn.id,
      metadata: { grn_number: grn.grn_number, status: payload.status },
    }),
  ]);

  return NextResponse.json({ grn }, { status: 201 });
}
