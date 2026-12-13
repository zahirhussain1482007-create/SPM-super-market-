"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Search,
  ShoppingCart,
  User,
  Package,
} from "lucide-react";
import { SpmLogo } from "@/components/brand/SpmLogo";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/utils";

export function ShopHeader({ isLoggedIn }: { isLoggedIn: boolean }) {
  const router = useRouter();
  const { totalItems, subtotal, deliveryArea, setDeliveryArea } = useCart();
  const [search, setSearch] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/shop/products?q=${encodeURIComponent(search.trim())}`);
  }

  return (
    <header className="hidden md:block sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 shrink-0">
          <Link href="/shop">
            <SpmLogo />
          </Link>
          <div className="hidden md:flex items-center gap-1.5 rounded-xl bg-[#F0FDF4] px-3 py-1.5 text-xs text-[#166534] border border-[#16A34A]/20">
            <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
            <select
              value={deliveryArea}
              onChange={(e) => setDeliveryArea(e.target.value)}
              className="bg-transparent font-medium focus:outline-none cursor-pointer"
              aria-label="Delivery location"
            >
              <option value="Green Park, 560001">Green Park, 560001</option>
              <option value="City Center, 560002">City Center, 560002</option>
              <option value="Market Road, 560003">Market Road, 560003</option>
            </select>
          </div>
        </div>

        <form
          onSubmit={handleSearch}
          className="hidden sm:flex flex-1 max-w-xl relative"
        >
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder='Search "milk", "atta", "tomatoes"...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAF9] pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:bg-white"
          />
        </form>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/shop/orders"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <Package className="h-4 w-4" />
            <span>Orders</span>
          </Link>

          <Link
            href={isLoggedIn ? "/shop/profile" : "/auth/login"}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#17251D] hover:bg-slate-50"
          >
            <User className="h-4 w-4 text-[#166534]" />
            <span>{isLoggedIn ? "Account" : "Login"}</span>
          </Link>

          <Link
            href="/shop/cart"
            className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#15803D] shadow-xs"
          >
            <ShoppingCart className="h-4 w-4" />
            {totalItems > 0 ? (
              <span>
                {totalItems} • {formatINR(subtotal)}
              </span>
            ) : (
              <span>Cart</span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="sm:hidden border-t border-slate-100 px-4 py-2.5 bg-white">
        <form onSubmit={handleSearch} className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            placeholder='Search "milk", "atta", "tomatoes"...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAF9] pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:bg-white"
          />
        </form>
      </div>
    </header>
  );
}
