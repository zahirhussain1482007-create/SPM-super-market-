import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { fromPaise, toPaise } from "@/lib/utils";

const PlaceOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
  address: z.object({
    recipient_name: z.string().min(2),
    phone: z.string().min(6),
    address_line1: z.string().min(3),
    address_line2: z.string().optional(),
    city: z.string().min(2),
    state: z.string().default("Karnataka"),
    pincode: z.string().min(4),
  }),
  delivery_slot: z.string().optional(),
  customer_notes: z.string().optional(),
  payment_method: z.enum(["COD", "RAZORPAY"]).default("COD"),
  idempotency_key: z.string().min(6),
});

export async function GET() {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  const { data: customer } = await supabase
    .from("customers")
    .select("id")
    .eq("user_id", auth.id)
    .maybeSingle();

  if (!customer) {
    return NextResponse.json({ orders: [] });
  }

  const { data: orders, error } = await supabase
    .from("orders")
    .select("*, order_items(*), order_status_history(*)")
    .eq("customer_id", customer.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: orders || [] });
}

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    return NextResponse.json(
      { error: "Please sign in to place an order." },
      { status: 401 }
    );
  }

  const body = await req.json();
  const parsed = PlaceOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid order details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const supabase = await createServerSupabaseClient();

  // Check idempotency key to prevent duplicate orders
  const { data: existingOrder } = await supabase
    .from("orders")
    .select("*")
    .eq("idempotency_key", payload.idempotency_key)
    .maybeSingle();

  if (existingOrder) {
    return NextResponse.json({ order: existingOrder, deduplicated: true });
  }

  // Ensure customer record exists
  let { data: customer } = await supabase
    .from("customers")
    .select("*")
    .eq("user_id", auth.id)
    .maybeSingle();

  if (!customer) {
    const { data: newCust } = await supabase
      .from("customers")
      .insert({
        user_id: auth.id,
        full_name: payload.address.recipient_name,
        phone: payload.address.phone,
        email: auth.email,
      })
      .select()
      .single();
    customer = newCust;
  }

  if (!customer) {
    return NextResponse.json(
      { error: "Customer profile could not be resolved." },
      { status: 500 }
    );
  }

  // Fetch authoritative product prices, GST, and inventory from server
  const productIds = payload.items.map((i) => i.productId);
  const [{ data: products }, { data: settings }] = await Promise.all([
    supabase
      .from("products")
      .select("*, inventory(*)")
      .in("id", productIds),
    supabase.from("store_settings").select("*").limit(1).maybeSingle(),
  ]);

  const productMap = new Map((products || []).map((p) => [p.id, p]));

  let subtotalPaise = 0;
  let taxPaise = 0;
  const orderItemsPayload: {
    product_id: string;
    product_name: string;
    sku: string;
    barcode: string | null;
    unit: string;
    quantity_ordered: number;
    mrp: number;
    unit_price: number;
    gst_percentage: number;
    tax_amount: number;
    line_total: number;
  }[] = [];

  for (const reqItem of payload.items) {
    const prod = productMap.get(reqItem.productId);
    if (!prod || !prod.is_active) {
      return NextResponse.json(
        { error: "One or more products are unavailable." },
        { status: 400 }
      );
    }

    const inv = Array.isArray(prod.inventory)
      ? prod.inventory[0]
      : prod.inventory;
    const available = inv?.available_quantity ?? 0;
    const purchasable = available - (prod.safety_stock || 0);

    if (purchasable < reqItem.quantity) {
      return NextResponse.json(
        {
          error: `Insufficient stock for "${prod.name}". Only ${Math.max(0, purchasable)} available.`,
        },
        { status: 400 }
      );
    }

    const unitPricePaise = toPaise(prod.selling_price);
    const lineTotalPaise = unitPricePaise * reqItem.quantity;
    const gstRate = Number(prod.gst_percentage || 0);
    // Inclusive GST breakdown
    const lineTaxPaise =
      gstRate > 0
        ? Math.round((lineTotalPaise * gstRate) / (100 + gstRate))
        : 0;

    subtotalPaise += lineTotalPaise - lineTaxPaise;
    taxPaise += lineTaxPaise;

    orderItemsPayload.push({
      product_id: prod.id,
      product_name: prod.name,
      sku: prod.sku,
      barcode: prod.barcode,
      unit: prod.unit,
      quantity_ordered: reqItem.quantity,
      mrp: Number(prod.mrp),
      unit_price: Number(prod.selling_price),
      gst_percentage: gstRate,
      tax_amount: fromPaise(lineTaxPaise),
      line_total: fromPaise(lineTotalPaise),
    });
  }

  const grossPaise = subtotalPaise + taxPaise;
  const freeThresholdPaise = toPaise(settings?.free_delivery_threshold ?? 499);
  const feePaise =
    grossPaise >= freeThresholdPaise ? 0 : toPaise(settings?.delivery_fee ?? 25);
  const totalPaise = grossPaise + feePaise;

  const orderNumber = `SPM-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_id: customer.id,
      delivery_address_snapshot: payload.address,
      status: "NEW_ORDER",
      payment_method: payload.payment_method,
      payment_status: "PENDING",
      subtotal: fromPaise(subtotalPaise),
      tax_amount: fromPaise(taxPaise),
      delivery_fee: fromPaise(feePaise),
      total_amount: fromPaise(totalPaise),
      delivery_slot: payload.delivery_slot || "Standard Delivery",
      customer_notes: payload.customer_notes || null,
      idempotency_key: payload.idempotency_key,
    })
    .select()
    .single();

  if (orderError || !order) {
    return NextResponse.json(
      { error: orderError?.message || "Failed to place order." },
      { status: 500 }
    );
  }

  // Reserve stock atomically for each item
  for (const item of orderItemsPayload) {
    const { error: reserveError } = await supabase.rpc("reserve_order_stock", {
      p_product_id: item.product_id,
      p_quantity: item.quantity_ordered,
      p_order_id: order.id,
      p_actor_id: auth.id,
    });
    if (reserveError) {
      return NextResponse.json(
        { error: reserveError.message },
        { status: 400 }
      );
    }
  }

  await Promise.all([
    supabase
      .from("order_items")
      .insert(orderItemsPayload.map((it) => ({ ...it, order_id: order.id }))),
    supabase.from("order_status_history").insert({
      order_id: order.id,
      from_status: null,
      to_status: "NEW_ORDER",
      notes: "Order placed by customer",
      changed_by: auth.id,
    }),
    supabase.from("payments").insert({
      order_id: order.id,
      method: payload.payment_method,
      status: "PENDING",
      amount: fromPaise(totalPaise),
    }),
    supabase.from("activity_logs").insert({
      actor_id: auth.id,
      actor_role: auth.role,
      action: "ORDER_PLACED",
      entity_type: "ORDER",
      entity_id: order.id,
      metadata: { order_number: order.order_number, total: fromPaise(totalPaise) },
    }),
  ]);

  return NextResponse.json({ order }, { status: 201 });
}
