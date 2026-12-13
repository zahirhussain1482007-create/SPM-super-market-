import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const StatusSchema = z.object({
  status: z.enum([
    "ACCEPTED",
    "PICKING",
    "PARTIALLY_AVAILABLE",
    "PACKED",
    "READY_FOR_DISPATCH",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
  ]),
  notes: z.string().optional(),
  packing_notes: z.string().optional(),
  driver_name: z.string().optional(),
  driver_phone: z.string().optional(),
  vehicle_number: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_FULFILMENT"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = StatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status update" }, { status: 400 });
  }

  const {
    status,
    notes,
    packing_notes,
    driver_name,
    driver_phone,
    vehicle_number,
  } = parsed.data;

  const supabase = await createServerSupabaseClient();
  const { data: order, error: fetchError } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .single();

  if (fetchError || !order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const updateFields: Record<string, unknown> = {
    status,
    assigned_to: order.assigned_to || auth.id,
  };
  if (packing_notes !== undefined) {
    updateFields.packing_notes = packing_notes;
  }
  if (status === "PACKED" && !order.invoice_number) {
    updateFields.invoice_number = `INV-${order.order_number}`;
  }
  if (status === "DELIVERED" && order.payment_method === "COD") {
    updateFields.payment_status = "PAID";
  }

  const { data: updated, error: updateError } = await supabase
    .from("orders")
    .update(updateFields)
    .eq("id", id)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  // Handle stock release on cancellation
  if (status === "CANCELLED" && order.status !== "CANCELLED") {
    for (const item of order.order_items || []) {
      await supabase.rpc("release_order_stock", {
        p_product_id: item.product_id,
        p_quantity: item.quantity_ordered,
        p_order_id: id,
        p_actor_id: auth.id,
        p_reason: notes || "Order cancelled during fulfilment",
      });
    }
  }

  // Handle sales deduction on delivery
  if (status === "DELIVERED" && order.status !== "DELIVERED") {
    for (const item of order.order_items || []) {
      const qty =
        item.quantity_picked > 0 ? item.quantity_picked : item.quantity_ordered;
      const { data: inv } = await supabase
        .from("inventory")
        .select("*")
        .eq("product_id", item.product_id)
        .single();

      if (inv) {
        await supabase
          .from("inventory")
          .update({
            total_quantity: Math.max(0, inv.total_quantity - qty),
            reserved_quantity: Math.max(
              0,
              inv.reserved_quantity - item.quantity_ordered
            ),
          })
          .eq("product_id", item.product_id);

        await supabase.from("stock_movements").insert({
          product_id: item.product_id,
          movement_type: "SALES_DEDUCTION",
          quantity_change: -qty,
          previous_available: inv.available_quantity,
          new_available: inv.available_quantity,
          reference_type: "ORDER",
          reference_id: id,
          notes: `Delivered order ${order.order_number}`,
          created_by: auth.id,
        });
      }
    }

    if (order.payment_method === "COD") {
      await supabase
        .from("payments")
        .update({ status: "PAID", verified_at: new Date().toISOString() })
        .eq("order_id", id);
    }
  }

  if (status === "OUT_FOR_DELIVERY" || status === "DELIVERED") {
    await supabase.from("delivery_assignments").upsert(
      {
        order_id: id,
        assigned_staff_id: auth.id,
        driver_name: driver_name || null,
        driver_phone: driver_phone || null,
        vehicle_number: vehicle_number || null,
        dispatched_at:
          status === "OUT_FOR_DELIVERY" ? new Date().toISOString() : undefined,
        delivered_at:
          status === "DELIVERED" ? new Date().toISOString() : undefined,
      },
      { onConflict: "order_id" }
    );
  }

  await Promise.all([
    supabase.from("order_status_history").insert({
      order_id: id,
      from_status: order.status,
      to_status: status,
      notes: notes || null,
      changed_by: auth.id,
    }),
    supabase.from("activity_logs").insert({
      actor_id: auth.id,
      actor_role: auth.role,
      action: `ORDER_STATUS_${status}`,
      entity_type: "ORDER",
      entity_id: id,
      metadata: { order_number: order.order_number, from: order.status, to: status },
    }),
  ]);

  return NextResponse.json({ order: updated });
}
