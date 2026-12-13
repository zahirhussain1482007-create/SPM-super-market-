import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id: productId } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: product, error: prodError } = await supabase
    .from("products")
    .select("id, name, barcode")
    .eq("id", productId)
    .single();

  if (prodError || !product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  let imageUrl: string | null = null;

  // 1. Try Open Food Facts by barcode first
  if (product.barcode) {
    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(product.barcode)}.json`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (res.ok) {
        const data = await res.json();
        imageUrl =
          data?.product?.image_front_url || data?.product?.image_url || null;
      }
    } catch {
      // Fallback to name search
    }
  }

  // 2. Fallback: search Open Food Facts by product name
  if (!imageUrl) {
    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(product.name)}&search_simple=1&action=process&json=1&page_size=5`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (res.ok) {
        const data = await res.json();
        const hit = (data?.products || []).find(
          (p: { image_front_url?: string; image_url?: string }) =>
            p.image_front_url || p.image_url
        );
        imageUrl = hit?.image_front_url || hit?.image_url || null;
      }
    } catch {
      // ignore timeout
    }
  }

  if (!imageUrl) {
    return NextResponse.json(
      {
        error:
          "No matching product photograph found on Open Food Facts. Please upload an image manually.",
      },
      { status: 404 }
    );
  }

  // Download image and store it in Supabase Storage (never depend on external host long-term)
  const imgRes = await fetch(imageUrl, { signal: AbortSignal.timeout(8000) });
  if (!imgRes.ok) {
    return NextResponse.json(
      { error: "Failed to download fetched image." },
      { status: 502 }
    );
  }

  const contentType = imgRes.headers.get("content-type") || "image/jpeg";
  const ext = contentType.includes("png")
    ? "png"
    : contentType.includes("webp")
      ? "webp"
      : "jpg";
  const buffer = Buffer.from(await imgRes.arrayBuffer());
  const storagePath = `products/${productId}/main/web-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("product-images")
    .upload(storagePath, buffer, { contentType, upsert: false });

  if (uploadError) {
    return NextResponse.json(
      { error: `Storage upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = supabase.storage
    .from("product-images")
    .getPublicUrl(storagePath);

  const { data: imageRecord, error: dbError } = await supabase
    .from("product_images")
    .insert({
      product_id: productId,
      storage_path: storagePath,
      image_url: publicUrlData.publicUrl,
      is_primary: true,
      approval_status: auth.role === "ADMIN" ? "APPROVED" : "PENDING",
      uploaded_by: auth.id,
      reviewed_by: auth.role === "ADMIN" ? auth.id : null,
      reviewed_at: auth.role === "ADMIN" ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ image: imageRecord, sourceUrl: imageUrl });
}
