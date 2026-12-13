"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Apple,
  Bell,
  ChevronRight,
  Coffee,
  Cookie,
  Croissant,
  Flame,
  LayoutGrid,
  MapPin,
  Milk,
  Search,
  ShoppingBasket,
  Sparkles,
  User,
  Wheat,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { MobileProductCard } from "@/components/shop/MobileProductCard";
import { formatINR } from "@/lib/utils";
import type { Category, Product } from "@/types/database";

function getCategoryIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("fruit") || n.includes("veg")) return Apple;
  if (n.includes("dairy") || n.includes("milk")) return Milk;
  if (n.includes("bakery") || n.includes("bread")) return Croissant;
  if (n.includes("snack")) return Cookie;
  if (n.includes("bev") || n.includes("drink") || n.includes("juice"))
    return Coffee;
  if (n.includes("staple") || n.includes("grocery") || n.includes("atta"))
    return Wheat;
  return ShoppingBasket;
}

export function MobileHomeView({
  categories,
  products,
  isLoggedIn,
}: {
  categories: Category[];
  products: Product[];
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const { deliveryArea, setDeliveryArea } = useCart();
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          (p.category?.name && p.category.name.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [query, products]);

  const flashDeals = useMemo(
    () => products.filter((p) => Number(p.mrp) > Number(p.selling_price)),
    [products]
  );
  const bestSellers = useMemo(
    () => products.filter((p) => p.is_bestseller),
    [products]
  );

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setShowSuggestions(false);
    router.push(`/shop/products?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <div className="md:hidden space-y-5">
      {/* Mobile Header */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#123D2B] text-white shadow-xs">
            <ShoppingBasket className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#176B4A] leading-none">
              SPM SUPERMARKET
            </p>
            <div className="flex items-center gap-1 mt-1">
              <MapPin className="h-3.5 w-3.5 text-[#159B72] shrink-0" />
              <select
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                aria-label="Select delivery location"
                className="bg-transparent text-xs font-bold text-[#17251D] focus:outline-none truncate max-w-[165px]"
              >
                <option value="Green Park, 560001">Green Park, 560001</option>
                <option value="City Center, 560002">City Center, 560002</option>
                <option value="Market Road, 560003">Market Road, 560003</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/shop/orders"
            aria-label="Order notifications"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E7EDE7] text-[#123D2B] shadow-2xs active:scale-95"
          >
            <Bell className="h-4 w-4" />
          </Link>
          <Link
            href={isLoggedIn ? "/shop/profile" : "/auth/login"}
            aria-label="Profile"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E1F2E8] text-[#123D2B] border border-[#159B72]/20 active:scale-95"
          >
            <User className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Rounded Search Bar with Dynamic Suggestions */}
      <div className="relative">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="h-4 w-4 text-[#738078] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onFocus={() => setShowSuggestions(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="Search for groceries..."
            className="h-12 w-full rounded-2xl border border-[#E7EDE7] bg-white pl-11 pr-10 text-sm text-[#17251D] placeholder:text-[#738078] shadow-[0_2px_10px_rgba(18,61,43,0.04)] focus:outline-none focus:ring-2 focus:ring-[#159B72]/30 focus:border-[#159B72]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setShowSuggestions(false);
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#738078]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-14 z-30 rounded-2xl border border-[#E7EDE7] bg-white shadow-lg overflow-hidden divide-y divide-[#F0F8F2]">
            {suggestions.map((item) => (
              <Link
                key={item.id}
                href={`/shop/products/${item.id}`}
                onClick={() => setShowSuggestions(false)}
                className="flex items-center justify-between px-4 py-3 text-sm active:bg-[#F0F8F2]"
              >
                <div className="min-w-0 pr-3">
                  <p className="font-semibold text-[#17251D] truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#738078]">{item.unit}</p>
                </div>
                <span className="text-xs font-bold text-[#123D2B] shrink-0">
                  {formatINR(item.selling_price)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Promotional Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#123D2B] via-[#176B4A] to-[#159B72] p-5 text-white shadow-[0_10px_24px_rgba(18,61,43,0.22)]">
        <div className="relative z-10 max-w-[62%] space-y-2">
          <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E1F2E8]">
            Farm Fresh Daily
          </span>
          <h1 className="text-xl font-extrabold leading-tight">
            Fresh Vegetables
          </h1>
          <p className="text-xs font-medium text-[#E1F2E8]">
            Up to 30% Off on daily essentials &amp; staples
          </p>
          <Link
            href="/shop/products"
            className="mt-2 inline-flex items-center gap-1 rounded-xl bg-[#FFF9EF] px-4 py-2 text-xs font-bold text-[#123D2B] shadow-xs active:scale-95 transition-transform"
          >
            <span>Shop Now</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {/* Realistic Grocery Basket Visual */}
        <div className="absolute -right-4 -bottom-4 h-36 w-36 rounded-full bg-white/10 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80"
            alt="Fresh Grocery Basket"
            className="h-full w-full rounded-full object-cover ring-4 ring-white/25"
          />
        </div>
      </section>

      {/* Category Shortcuts Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#123D2B]">Categories</h2>
          <Link
            href="/shop/categories"
            className="inline-flex items-center text-xs font-semibold text-[#159B72]"
          >
            See all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {categories.slice(0, 7).map((cat) => {
            const Icon = getCategoryIcon(cat.name);
            return (
              <Link
                key={cat.id}
                href={`/shop/products?categoryId=${cat.id}`}
                className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
              >
                <div className="flex h-14 w-full items-center justify-center rounded-2xl bg-[#E1F2E8] text-[#123D2B] border border-[#E7EDE7]">
                  <Icon className="h-6 w-6" strokeWidth={1.9} />
                </div>
                <span className="text-[11px] font-semibold text-[#17251D] text-center line-clamp-1">
                  {cat.name.split(" ")[0]}
                </span>
              </Link>
            );
          })}
          <Link
            href="/shop/categories"
            className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform"
          >
            <div className="flex h-14 w-full items-center justify-center rounded-2xl bg-[#F0F8F2] text-[#176B4A] border border-[#E7EDE7]">
              <LayoutGrid className="h-6 w-6" strokeWidth={1.9} />
            </div>
            <span className="text-[11px] font-semibold text-[#17251D] text-center">
              More
            </span>
          </Link>
        </div>
      </section>

      {/* Flash Deals Horizontal Carousel */}
      {flashDeals.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[#159B72]" />
              <h2 className="text-base font-bold text-[#123D2B]">
                Flash Deals
              </h2>
            </div>
            <Link
              href="/shop/products"
              className="text-xs font-semibold text-[#159B72]"
            >
              View all
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-3.5 px-3.5">
            {flashDeals.map((p) => (
              <MobileProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      )}

      {/* Best Selling 2-Column Grid */}
      {bestSellers.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#159B72]" />
              <h2 className="text-base font-bold text-[#123D2B]">
                Best Selling
              </h2>
            </div>
            <Link
              href="/shop/products"
              className="text-xs font-semibold text-[#159B72]"
            >
              See all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {bestSellers.slice(0, 6).map((p) => (
              <MobileProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended Products */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#123D2B]">
            Recommended for You
          </h2>
          <Link
            href="/shop/products"
            className="text-xs font-semibold text-[#159B72]"
          >
            Explore
          </Link>
        </div>
        {products.length === 0 ? (
          <div className="rounded-2xl border border-[#E7EDE7] bg-white p-8 text-center text-sm text-[#738078]">
            No products available yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map((p) => (
              <MobileProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
