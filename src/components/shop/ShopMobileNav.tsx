"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Package, ShoppingCart, User } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";

export function ShopMobileNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const pathname = usePathname();
  const { totalItems, badgePulseKey } = useCart();

  const isHome = pathname === "/shop";
  const isCategories = pathname.startsWith("/shop/categories");
  const isCart = pathname.startsWith("/shop/cart");
  const isOrders = pathname.startsWith("/shop/orders");
  const isProfile = pathname.startsWith("/shop/profile");

  const profileHref = isLoggedIn ? "/shop/profile" : "/auth/login";

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#FFFFFF] rounded-t-3xl border-t border-[#E7EDE7] shadow-[0_-8px_28px_rgba(18,61,43,0.10)] pb-safe"
    >
      <div className="grid grid-cols-5 items-end h-[68px] px-1">
        {/* 1. Home */}
        <Link
          href="/shop"
          className={cn(
            "flex flex-col items-center justify-center gap-1 h-full min-h-[44px] transition-colors active:scale-95",
            isHome ? "text-[#123D2B]" : "text-[#738078]"
          )}
        >
          <Home
            className={cn("h-5 w-5 transition-transform", isHome && "scale-105")}
            strokeWidth={isHome ? 2.4 : 1.9}
          />
          <span
            className={cn(
              "text-[11px] leading-none",
              isHome ? "font-bold text-[#123D2B]" : "font-medium"
            )}
          >
            Home
          </span>
        </Link>

        {/* 2. Categories */}
        <Link
          href="/shop/categories"
          className={cn(
            "flex flex-col items-center justify-center gap-1 h-full min-h-[44px] transition-colors active:scale-95",
            isCategories ? "text-[#123D2B]" : "text-[#738078]"
          )}
        >
          <LayoutGrid
            className={cn(
              "h-5 w-5 transition-transform",
              isCategories && "scale-105"
            )}
            strokeWidth={isCategories ? 2.4 : 1.9}
          />
          <span
            className={cn(
              "text-[11px] leading-none",
              isCategories ? "font-bold text-[#123D2B]" : "font-medium"
            )}
          >
            Categories
          </span>
        </Link>

        {/* 3. Special Central Raised Cart Button */}
        <Link
          href="/shop/cart"
          aria-label={`Cart with ${totalItems} items`}
          className="flex flex-col items-center justify-end pb-2 h-full active:scale-95 transition-transform"
        >
          <div
            className={cn(
              "relative -mt-7 flex h-14 w-14 items-center justify-center rounded-full shadow-[0_8px_20px_rgba(18,61,43,0.32)] ring-4 ring-[#FFFFFF] transition-colors",
              isCart
                ? "bg-[#159B72] text-white"
                : "bg-[#123D2B] text-white hover:bg-[#176B4A]"
            )}
          >
            <ShoppingCart className="h-6 w-6" strokeWidth={2.2} />
            {totalItems > 0 && (
              <span
                key={badgePulseKey}
                className="animate-spm-badge-bounce absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white shadow-xs ring-2 ring-white"
              >
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </div>
          <span
            className={cn(
              "text-[11px] leading-none mt-1",
              isCart ? "font-bold text-[#123D2B]" : "font-semibold text-[#123D2B]"
            )}
          >
            Cart
          </span>
        </Link>

        {/* 4. Orders */}
        <Link
          href="/shop/orders"
          className={cn(
            "flex flex-col items-center justify-center gap-1 h-full min-h-[44px] transition-colors active:scale-95",
            isOrders ? "text-[#123D2B]" : "text-[#738078]"
          )}
        >
          <Package
            className={cn("h-5 w-5 transition-transform", isOrders && "scale-105")}
            strokeWidth={isOrders ? 2.4 : 1.9}
          />
          <span
            className={cn(
              "text-[11px] leading-none",
              isOrders ? "font-bold text-[#123D2B]" : "font-medium"
            )}
          >
            Orders
          </span>
        </Link>

        {/* 5. Profile */}
        <Link
          href={profileHref}
          className={cn(
            "flex flex-col items-center justify-center gap-1 h-full min-h-[44px] transition-colors active:scale-95",
            isProfile ? "text-[#123D2B]" : "text-[#738078]"
          )}
        >
          <User
            className={cn(
              "h-5 w-5 transition-transform",
              isProfile && "scale-105"
            )}
            strokeWidth={isProfile ? 2.4 : 1.9}
          />
          <span
            className={cn(
              "text-[11px] leading-none",
              isProfile ? "font-bold text-[#123D2B]" : "font-medium"
            )}
          >
            Profile
          </span>
        </Link>
      </div>
    </nav>
  );
}
