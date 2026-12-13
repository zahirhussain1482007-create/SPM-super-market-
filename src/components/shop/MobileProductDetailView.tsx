"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { MobileProductCard } from "@/components/shop/MobileProductCard";
import { computeDiscountPercent, formatINR } from "@/lib/utils";
import type { Product } from "@/types/database";

export function MobileProductDetailView({
  product,
  relatedProducts,
}: {
  product: Product;
  relatedProducts: Product[];
}) {
  const { addItem, wishlist, toggleWishlist } = useCart();

  const approvedImages = (product.product_images || []).filter(
    (img) => img.approval_status === "APPROVED"
  );
  const primaryImage =
    approvedImages.find((i) => i.is_primary)?.image_url ||
    approvedImages[0]?.image_url ||
    null;

  const [activeImage, setActiveImage] = useState<string | null>(primaryImage);
  const [qty, setQty] = useState(1);

  const available = product.inventory?.available_quantity ?? 0;
  const purchasable = Math.max(0, available - (product.safety_stock || 0));
  const discount = computeDiscountPercent(product.mrp, product.selling_price);
  const isWishlisted = wishlist.includes(product.id);

  function handleAdd() {
    if (purchasable <= 0) return;
    addItem(
      {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        sellingPrice: Number(product.selling_price),
        mrp: Number(product.mrp),
        imageUrl: primaryImage,
      },
      qty
    );
  }

  return (
    <div className="md:hidden space-y-5">
      {/* Image Card with Back + Wishlist */}
      <div className="relative rounded-3xl bg-white border border-[#E7EDE7] overflow-hidden shadow-[0_4px_16px_rgba(18,61,43,0.06)]">
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between">
          <Link
            href="/shop/products"
            aria-label="Back to products"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#123D2B] shadow-sm border border-[#E7EDE7] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={
              isWishlisted ? "Remove from wishlist" : "Add to wishlist"
            }
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#123D2B] shadow-sm border border-[#E7EDE7] active:scale-95"
          >
            <Heart
              className={`h-5 w-5 ${
                isWishlisted ? "fill-[#EF4444] text-[#EF4444]" : "text-[#123D2B]"
              }`}
            />
          </button>
        </div>

        <div className="aspect-square bg-[#F0F8F2] flex items-center justify-center">
          {activeImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeImage}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <ShoppingBag className="h-16 w-16 text-[#176B4A]/30" />
          )}
        </div>

        {approvedImages.length > 1 && (
          <div className="flex gap-2 p-3 overflow-x-auto no-scrollbar bg-white">
            {approvedImages.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImage(img.image_url)}
                className={`h-14 w-14 shrink-0 rounded-xl overflow-hidden border-2 ${
                  activeImage === img.image_url
                    ? "border-[#159B72]"
                    : "border-[#E7EDE7]"
                }`}
              >
                {img.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={img.image_url}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Info Card */}
      <div className="rounded-3xl bg-white border border-[#E7EDE7] p-4 space-y-4 shadow-[0_2px_12px_rgba(18,61,43,0.04)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="rounded-full bg-[#E1F2E8] px-2.5 py-0.5 text-[11px] font-bold text-[#123D2B]">
              {product.category?.name || "Grocery"}
            </span>
            {product.brand && (
              <span className="text-xs font-medium text-[#738078]">
                {product.brand}
              </span>
            )}
          </div>
          <h1 className="text-xl font-extrabold text-[#17251D] leading-snug">
            {product.name}
          </h1>
          <p className="text-xs font-semibold text-[#738078]">{product.unit}</p>
        </div>

        {/* Price + Stock */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#123D2B]">
              {formatINR(product.selling_price)}
            </span>
            {product.mrp > product.selling_price && (
              <>
                <span className="text-sm text-[#738078] line-through">
                  {formatINR(product.mrp)}
                </span>
                <span className="rounded-lg bg-[#E5F4E9] px-2 py-0.5 text-xs font-bold text-[#123D2B]">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              purchasable > 0
                ? "bg-[#F0F8F2] text-[#176B4A]"
                : "bg-red-50 text-red-600"
            }`}
          >
            {purchasable > 0 && <CheckCircle2 className="h-3.5 w-3.5" />}
            {purchasable > 0 ? "In Stock" : "Out of Stock"}
          </span>
        </div>

        {/* Description */}
        <p className="text-sm text-[#738078] leading-relaxed">
          {product.description ||
            "Fresh quality grocery item sourced and packed by SPM SUPERMARKET."}
        </p>

        {/* Quantity Selector + Add to Cart */}
        {purchasable > 0 ? (
          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-2xl border border-[#E7EDE7] bg-[#F0F8F2] h-12 px-1.5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#123D2B] active:bg-[#E1F2E8]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold text-[#123D2B]">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(purchasable, q + 1))}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#123D2B] active:bg-[#E1F2E8]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 h-12 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#159B72] text-white font-bold text-sm shadow-[0_6px_16px_rgba(21,155,114,0.32)] active:scale-[0.98] transition-transform"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>
                Add to Cart • {formatINR(Number(product.selling_price) * qty)}
              </span>
            </button>
          </div>
        ) : (
          <div className="h-12 flex items-center justify-center rounded-2xl bg-[#F0F8F2] text-sm font-bold text-[#738078]">
            Currently Out of Stock
          </div>
        )}
      </div>

      {/* You May Also Like Carousel */}
      {relatedProducts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#123D2B]">
            You May Also Like
          </h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-3.5 px-3.5">
            {relatedProducts.map((rp) => (
              <MobileProductCard key={rp.id} product={rp} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
