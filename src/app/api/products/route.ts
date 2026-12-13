import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

const CreateProductSchema = z.object({
  sku: z.string().min(2),
  barcode: z.string().optional().nullable(),
  name: z.string().min(2),
  category_id: z.string().uuid().optional().nullable(),
  brand: z.string().optional().nullable(),
  unit: z.string().min(1).default("1 pc"),
  package_size: z.string().optional().nullable(),
  mrp: z.number().nonnegative(),
  selling_price: z.number().nonnegative(),
  gst_percentage: z.number().min(0).max(100).default(0),
  description: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
  is_ecommerce_visible: z.boolean().default(false),
  low_stock_threshold: z.number().int().nonnegative().default(10),
  safety_stock: z.number().int().nonnegative().default(0),
});

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const categoryId = searchParams.get("categoryId")?.trim();

  let query = supabase
    .from("products")
    .select(
      `
      *,
      category:categories(id, name, slug),
      product_images(*),
      inventory(*)
    `
    )
    .order("created_at", { ascending: false });

  if (q) {
    query = query.or(
      `name.ilike.%${q}%,sku.ilike.%${q}%,barcode.ilike.%${q}%`
    );
  }
  if (categoryId) {
    query = query.eq("category_id", categoryId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ products: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = CreateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const p = parsed.data;
  const supabase = await createServerSupabaseClient();
  const slug = `${slugify(p.name)}-${Date.now().toString(36).slice(-4)}`;

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      sku: p.sku.trim(),
      barcode: p.barcode?.trim() || null,
      name: p.name.trim(),
      slug,
      category_id: p.category_id || null,
      brand: p.brand?.trim() || null,
      unit: p.unit.trim(),
      package_size: p.package_size?.trim() || null,
      mrp: p.mrp,
      selling_price: p.selling_price,
      gst_percentage: p.gst_percentage,
      description: p.description?.trim() || null,
      is_active: p.is_active,
      is_ecommerce_visible: p.is_ecommerce_visible,
      low_stock_threshold: p.low_stock_threshold,
      safety_stock: p.safety_stock,
      created_by: auth.id,
    })
    .select()
    .single();

  if (error || !product) {
    return NextResponse.json(
      { error: error?.message || "Failed to create product." },
      { status: 400 }
    );
  }

  await Promise.all([
    supabase.from("inventory").insert({
      product_id: product.id,
      total_quantity: 0,
      available_quantity: 0,
    }),
    supabase.from("activity_logs").insert({
      actor_id: auth.id,
      actor_role: auth.role,
      action: "PRODUCT_CREATED",
      entity_type: "PRODUCT",
      entity_id: product.id,
      metadata: { sku: product.sku, name: product.name },
    }),
  ]);

  return NextResponse.json({ product }, { status: 201 });
}
