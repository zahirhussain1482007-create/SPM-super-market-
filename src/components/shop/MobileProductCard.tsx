"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { computeDiscountPercent, formatINR } from "@/lib/utils";
import type { Product } from "@/types/database";

export function MobileProductCard({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const { items, addItem, updateQty } = useCart();
  const cartItem = items.find((i) => i.productId === product.id);

  const approvedImages = (product.product_images || []).filter(
    (img) => img.approval_status === "APPROVED"
  );
  const primaryImg =
    approvedImages.find((img) => img.is_primary)?.image_url ||
    approvedImages[0]?.image_url ||
    null;

  const available = product.inventory?.available_quantity ?? 0;
  const purchasable = Math.max(0, available - (product.safety_stock || 0));
  const discount = computeDiscountPercent(product.mrp, product.selling_price);

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border border-[#E7EDE7] bg-white p-2.5 shadow-[0_2px_10px_rgba(18,61,43,0.05)] ${
        compact ? "w-[152px] shrink-0" : "w-full"
      }`}
    >
      <div>
        <Link
          href={`/shop/products/${product.id}`}
          className="relative block aspect-square rounded-xl bg-[#F0F8F2] overflow-hidden mb-2"
        >
          {primaryImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={primaryImg}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-[#176B4A]/40">
              <ShoppingBag className="h-8 w-8" />
            </div>
          )}
          {discount > 0 && (
            <span className="absolute top-1.5 left-1.5 rounded-lg bg-[#E5F4E9] px-1.5 py-0.5 text-[10px] font-bold text-[#123D2B] shadow-2xs">
              {discount}% OFF
            </span>
          )}
        </Link>

        <p className="text-[11px] font-medium text-[#738078] truncate">
          {product.unit}
        </p>
        <Link href={`/shop/products/${product.id}`}>
          <h3 className="text-[13px] font-semibold text-[#17251D] leading-snug line-clamp-2 min-h-[34px] mt-0.5">
            {product.name}
          </h3>
        </Link>
      </div>

      <div className="mt-2 pt-1 flex items-end justify-between gap-1.5">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#123D2B] leading-tight">
            {formatINR(product.selling_price)}
          </p>
          {product.mrp > product.selling_price && (
            <p className="text-[11px] text-[#738078] line-through leading-tight">
              {formatINR(product.mrp)}
            </p>
          )}
        </div>

        {purchasable <= 0 ? (
          <span className="rounded-lg bg-[#F0F8F2] px-2 py-1 text-[10px] font-semibold text-[#738078]">
            Out
          </span>
        ) : cartItem ? (
          <div className="inline-flex items-center rounded-full bg-[#159B72] text-white h-8 px-1 shadow-xs">
            <button
              type="button"
              onClick={() => updateQty(product.id, cartItem.quantity - 1)}
              aria-label="Decrease quantity"
              className="flex h-7 w-7 items-center justify-center rounded-full active:bg-[#123D2B]/20"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-1 text-xs font-bold min-w-[16px] text-center">
              {cartItem.quantity}
            </span>
            <button
              type="button"
              onClick={() => {
                if (cartItem.quantity < purchasable) {
                  updateQty(product.id, cartItem.quantity + 1);
                }
              }}
              aria-label="Increase quantity"
              className="flex h-7 w-7 items-center justify-center rounded-full active:bg-[#123D2B]/20"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() =>
              addItem({
                productId: product.id,
                name: product.name,
                unit: product.unit,
                sellingPrice: Number(product.selling_price),
                mrp: Number(product.mrp),
                imageUrl: primaryImg,
              })
            }
            aria-label={`Add ${product.name} to cart`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#159B72] text-white shadow-[0_4px_12px_rgba(21,155,114,0.35)] active:scale-90 transition-transform"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </div>
  );
}
