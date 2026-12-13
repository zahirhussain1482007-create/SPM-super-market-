import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShoppingBag, ArrowLeft } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeDiscountPercent, formatINR } from "@/lib/utils";
import { AddToCartButton } from "@/components/shop/AddToCartButton";
import { MobileProductDetailView } from "@/components/shop/MobileProductDetailView";
import type { Product } from "@/types/database";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("products")
    .select(
      `
      *,
      category:categories(id, name, slug),
      product_images(*),
      inventory(*)
    `
    )
    .eq("id", id)
    .single();

  const product = data as Product | null;
  if (!product) {
    notFound();
  }

  const { data: relatedData } = await supabase
    .from("products")
    .select(
      `
      *,
      category:categories(id, name, slug),
      product_images(*),
      inventory(*)
    `
    )
    .eq("is_active", true)
    .eq("is_ecommerce_visible", true)
    .neq("id", product.id)
    .limit(6);

  const relatedProducts = (relatedData as Product[]) || [];

  const approvedImages = (product.product_images || []).filter(
    (img) => img.approval_status === "APPROVED"
  );
  const primaryImage =
    approvedImages.find((i) => i.is_primary)?.image_url ||
    approvedImages[0]?.image_url ||
    null;

  const discount = computeDiscountPercent(product.mrp, product.selling_price);
  const available = product.inventory?.available_quantity ?? 0;
  const purchasable = Math.max(0, available - (product.safety_stock || 0));

  return (
    <>
      <MobileProductDetailView
        product={product}
        relatedProducts={relatedProducts}
      />
      <div className="hidden md:block space-y-6">
      <Link
        href="/shop/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#166534] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Products</span>
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="space-y-3">
          <div className="aspect-square rounded-2xl bg-[#F8FAF9] overflow-hidden flex items-center justify-center border border-slate-100">
            {primaryImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={primaryImage}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <ShoppingBag className="h-16 w-16 text-slate-300" />
            )}
          </div>
          {approvedImages.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {approvedImages.map((img) => (
                <div
                  key={img.id}
                  className="aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                >
                  {img.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#16A34A]">
              {product.category?.name || "Grocery"} • {product.unit}
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-[#17251D] mt-1">
              {product.name}
            </h1>
            {product.brand && (
              <p className="text-sm text-slate-500 mt-0.5">
                Brand: {product.brand}
              </p>
            )}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-[#166534]">
              {formatINR(product.selling_price)}
            </span>
            {product.mrp > product.selling_price && (
              <>
                <span className="text-base text-slate-400 line-through">
                  {formatINR(product.mrp)}
                </span>
                <span className="rounded-lg bg-[#F0FDF4] px-2.5 py-1 text-xs font-bold text-[#166534]">
                  Save {discount}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {product.description ||
              "Fresh quality product from SPM SUPERMARKET."}
          </p>

          <div className="pt-2">
            {purchasable > 0 ? (
              <AddToCartButton
                product={{
                  productId: product.id,
                  name: product.name,
                  unit: product.unit,
                  sellingPrice: Number(product.selling_price),
                  mrp: Number(product.mrp),
                  imageUrl: primaryImage,
                }}
              />
            ) : (
              <div className="inline-block rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-500">
                Currently Out of Stock
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 space-y-1">
            <p>SKU: {product.sku}</p>
            <p>GST: {product.gst_percentage}% (inclusive)</p>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}
