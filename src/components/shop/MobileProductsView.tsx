"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, SlidersHorizontal } from "lucide-react";
import { MobileProductCard } from "@/components/shop/MobileProductCard";
import type { Category, Product } from "@/types/database";

export function MobileProductsView({
  categories,
  products,
  initialQuery,
  activeCategoryId,
}: {
  categories: Category[];
  products: Product[];
  initialQuery?: string;
  activeCategoryId?: string;
}) {
  const [search, setSearch] = useState(initialQuery || "");
  const [sortBy, setSortBy] = useState<
    "default" | "price_asc" | "price_desc" | "discount"
  >("default");

  const activeCategory = categories.find((c) => c.id === activeCategoryId);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products;
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q))
      );
    }
    const sorted = [...list];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => Number(a.selling_price) - Number(b.selling_price));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => Number(b.selling_price) - Number(a.selling_price));
    } else if (sortBy === "discount") {
      sorted.sort(
        (a, b) =>
          Number(b.mrp) -
          Number(b.selling_price) -
          (Number(a.mrp) - Number(a.selling_price))
      );
    }
    return sorted;
  }, [products, search, sortBy]);

  return (
    <div className="md:hidden space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/shop/categories"
            aria-label="Back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white border border-[#E7EDE7] text-[#123D2B] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-[#123D2B] truncate">
              {activeCategory ? activeCategory.name : "All Groceries"}
            </h1>
            <p className="text-[11px] text-[#738078]">
              {filtered.length} {filtered.length === 1 ? "item" : "items"}
            </p>
          </div>
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-1 rounded-xl border border-[#E7EDE7] bg-white px-2.5 h-10 shrink-0">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#176B4A]" />
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as
                  | "default"
                  | "price_asc"
                  | "price_desc"
                  | "discount"
              )
            }
            aria-label="Sort products"
            className="bg-transparent text-xs font-semibold text-[#17251D] focus:outline-none"
          >
            <option value="default">Sort</option>
            <option value="price_asc">Price: Low</option>
            <option value="price_desc">Price: High</option>
            <option value="discount">Best Offer</option>
          </select>
        </div>
      </header>

      {/* Search */}
      <div className="relative">
        <Search className="h-4 w-4 text-[#738078] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter in this aisle..."
          className="h-11 w-full rounded-2xl border border-[#E7EDE7] bg-white pl-10 pr-4 text-sm text-[#17251D] placeholder:text-[#738078] focus:outline-none focus:border-[#159B72]"
        />
      </div>

      {/* Category Filter Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 pb-1">
        <Link
          href="/shop/products"
          className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold border transition-colors ${
            !activeCategoryId
              ? "bg-[#123D2B] text-white border-[#123D2B]"
              : "bg-white text-[#17251D] border-[#E7EDE7]"
          }`}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/shop/products?categoryId=${c.id}`}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold border transition-colors ${
              activeCategoryId === c.id
                ? "bg-[#123D2B] text-white border-[#123D2B]"
                : "bg-white text-[#17251D] border-[#E7EDE7]"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {/* 2-Column Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E7EDE7] bg-white p-10 text-center text-sm text-[#738078]">
          No products found matching your filter.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((p) => (
            <MobileProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
