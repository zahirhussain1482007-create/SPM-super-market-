"use client";

import React from "react";
import Link from "next/link";
import {
  Apple,
  ArrowLeft,
  ChevronRight,
  Coffee,
  Cookie,
  Croissant,
  Milk,
  Search,
  ShoppingBasket,
  Wheat,
} from "lucide-react";
import type { Category } from "@/types/database";

function getCategoryIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("fruit") || n.includes("veg")) return Apple;
  if (n.includes("dairy") || n.includes("milk")) return Milk;
  if (n.includes("bakery")) return Croissant;
  if (n.includes("snack")) return Cookie;
  if (n.includes("bev")) return Coffee;
  if (n.includes("staple") || n.includes("grocery")) return Wheat;
  return ShoppingBasket;
}

export function MobileCategoriesView({
  categories,
  countsByCategory,
}: {
  categories: Category[];
  countsByCategory: Record<string, number>;
}) {
  return (
    <div className="md:hidden space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between py-1">
        <div className="flex items-center gap-3">
          <Link
            href="/shop"
            aria-label="Back to Home"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E7EDE7] text-[#123D2B] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-lg font-bold text-[#123D2B]">Categories</h1>
        </div>
        <Link
          href="/shop/products"
          aria-label="Search products"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E7EDE7] text-[#123D2B] active:scale-95"
        >
          <Search className="h-5 w-5" />
        </Link>
      </header>

      {/* Category Cards */}
      <div className="grid grid-cols-1 gap-3">
        {categories.map((cat) => {
          const Icon = getCategoryIcon(cat.name);
          const count = countsByCategory[cat.id] ?? 0;
          return (
            <Link
              key={cat.id}
              href={`/shop/products?categoryId=${cat.id}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7EDE7] bg-white p-3.5 shadow-[0_2px_10px_rgba(18,61,43,0.04)] active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E1F2E8] text-[#123D2B]">
                  <Icon className="h-6 w-6" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#17251D] truncate">
                    {cat.name}
                  </h2>
                  {cat.description && (
                    <p className="text-xs text-[#738078] line-clamp-1 mt-0.5">
                      {cat.description}
                    </p>
                  )}
                  <span className="inline-block mt-1 rounded-full bg-[#F0F8F2] px-2 py-0.5 text-[10px] font-semibold text-[#176B4A]">
                    {count} {count === 1 ? "product" : "products"}
                  </span>
                </div>
              </div>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0F8F2] text-[#123D2B]">
                <ChevronRight className="h-4 w-4" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
