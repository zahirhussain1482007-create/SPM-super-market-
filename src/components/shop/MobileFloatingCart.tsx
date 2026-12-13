"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  ChevronRight,
  ShoppingBag,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";

export function MobileFloatingCart() {
  const pathname = usePathname();
  const { lastAdded, dismissToast, totalItems, subtotal } = useCart();

  // Never show redundant floating cart controls on Cart or Checkout pages
  if (
    pathname.startsWith("/shop/cart") ||
    pathname.startsWith("/shop/checkout")
  ) {
    return null;
  }

  return (
    <div
      className="md:hidden fixed inset-x-3 z-40 pointer-events-none"
      style={{
        bottom: "calc(84px + env(safe-area-inset-bottom, 0px))",
      }}
    >
      {/* Animated Floating Add-to-Cart Popup */}
      {lastAdded ? (
        <div
          key={lastAdded.timestamp}
          role="status"
          aria-live="polite"
          className="animate-spm-slide-up pointer-events-auto flex items-center gap-3 rounded-2xl bg-white border border-[#E7EDE7] p-3 shadow-[0_12px_32px_rgba(18,61,43,0.18)]"
        >
          {/* Product Thumbnail */}
          <div className="h-11 w-11 shrink-0 rounded-xl bg-[#F0F8F2] overflow-hidden border border-[#E7EDE7] flex items-center justify-center">
            {lastAdded.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={lastAdded.imageUrl}
                alt={lastAdded.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <ShoppingBag className="h-5 w-5 text-[#176B4A]" />
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#159B72]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Added to cart!</span>
            </div>
            <p className="text-xs font-semibold text-[#17251D] truncate mt-0.5">
              {lastAdded.name} × {lastAdded.quantityAdded}
            </p>
          </div>

          {/* View Cart CTA */}
          <Link
            href="/shop/cart"
            onClick={dismissToast}
            className="shrink-0 inline-flex items-center gap-0.5 rounded-xl bg-[#159B72] px-3 py-2 text-xs font-bold text-white shadow-xs active:scale-95 transition-transform"
          >
            <span>View Cart</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>

          {/* Close Button */}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="shrink-0 p-1 rounded-lg text-[#738078] hover:bg-[#F0F8F2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : totalItems > 0 ? (
        /* Persistent Floating Mini-Cart Indicator */
        <Link
          href="/shop/cart"
          className="pointer-events-auto flex items-center justify-between rounded-2xl bg-[#123D2B] px-4 py-2.5 text-white shadow-[0_10px_26px_rgba(18,61,43,0.28)] active:scale-[0.98] transition-transform"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#159B72] text-xs font-bold">
              {totalItems}
            </span>
            <div className="leading-tight">
              <p className="text-[11px] text-[#E1F2E8]">
                {totalItems} {totalItems === 1 ? "item" : "items"} in cart
              </p>
              <p className="text-sm font-bold">{formatINR(subtotal)}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl bg-[#159B72] px-3 py-1.5 text-xs font-bold">
            View Cart
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      ) : null}
    </div>
  );
}
