"use client";

import React from "react";
import Link from "next/link";
import { Plus, Minus, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { computeDiscountPercent, formatINR } from "@/lib/utils";
import type { Product } from "@/types/database";

export function ProductCard({ product }: { product: Product }) {
  const { items, addItem, updateQty } = useCart();
  const cartItem = items.find((i) => i.productId === product.id);

  // Only approved product images are shown on customer website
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
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 transition-shadow hover:shadow-md">
      <div>
        <Link
          href={`/shop/products/${product.id}`}
          className="block relative aspect-square rounded-xl bg-[#F8FAF9] overflow-hidden mb-3"
        >
          {primaryImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={primaryImg}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-slate-300">
              <ShoppingBag className="h-10 w-10" />
              <span className="text-[10px] mt-1 font-medium text-slate-400">
                SPM Fresh
              </span>
            </div>
          )}
          {discount > 0 && (
            <span className="absolute top-2 left-2 rounded-lg bg-[#166534] px-2 py-0.5 text-[10px] font-bold text-white">
              {discount}% OFF
            </span>
          )}
        </Link>

        <p className="text-[11px] font-medium text-slate-400">
          {product.unit}
        </p>
        <Link href={`/shop/products/${product.id}`}>
          <h3 className="text-sm font-semibold text-[#17251D] line-clamp-2 mt-0.5 hover:text-[#166534]">
            {product.name}
          </h3>
        </Link>
      </div>

      <div className="mt-3 pt-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#17251D]">
            {formatINR(product.selling_price)}
          </p>
          {product.mrp > product.selling_price && (
            <p className="text-[11px] text-slate-400 line-through">
              {formatINR(product.mrp)}
            </p>
          )}
        </div>

        {purchasable <= 0 ? (
          <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
            Out of stock
          </span>
        ) : cartItem ? (
          <div className="inline-flex items-center rounded-xl bg-[#16A34A] text-white h-8">
            <button
              type="button"
              onClick={() =>
                updateQty(product.id, cartItem.quantity - 1)
              }
              className="px-2 h-full hover:bg-[#15803D] rounded-l-xl cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-xs font-bold">{cartItem.quantity}</span>
            <button
              type="button"
              onClick={() => {
                if (cartItem.quantity < purchasable) {
                  updateQty(product.id, cartItem.quantity + 1);
                }
              }}
              className="px-2 h-full hover:bg-[#15803D] rounded-r-xl cursor-pointer"
              aria-label="Increase quantity"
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
            className="rounded-xl border border-[#16A34A] bg-[#F0FDF4] px-3.5 py-1.5 text-xs font-bold text-[#166534] hover:bg-[#16A34A] hover:text-white transition-colors cursor-pointer"
          >
            ADD
          </button>
        )}
      </div>
    </div>
  );
}
