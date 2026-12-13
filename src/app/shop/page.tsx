import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Tag, Truck } from "lucide-react";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { ProductCard } from "@/components/shop/ProductCard";
import { MobileHomeView } from "@/components/shop/MobileHomeView";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import type { Category, Product } from "@/types/database";

export default async function ShopHomePage() {
  let categories: Category[] = [];
  let products: Product[] = [];

  if (isSupabaseServerConfigured()) {
    const supabase = await createServerSupabaseClient();
    const [{ data: cats }, { data: prods }] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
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
        .order("created_at", { ascending: false }),
    ]);

    categories = (cats as Category[]) || [];
    products = (prods as Product[]) || [];
  }

  const auth = await getCurrentUserWithRole();
  const bestsellers = products.filter((p) => p.is_bestseller);
  const featured = products.filter((p) => p.is_featured);
  const offers = products.filter((p) => Number(p.mrp) > Number(p.selling_price));

  return (
    <>
      <MobileHomeView
        categories={categories}
        products={products}
        isLoggedIn={Boolean(auth)}
      />
      <div className="hidden md:block space-y-8">
      {/* Promotional Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#166534] to-[#16A34A] p-6 md:p-10 text-white shadow-sm">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Truck className="h-3.5 w-3.5" />
            <span>Free delivery on orders above ₹499</span>
          </div>
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
            Fresh Groceries &amp; Daily Essentials from SPM SUPERMARKET
          </h1>
          <p className="text-sm md:text-base text-emerald-50">
            Farm-fresh vegetables, dairy, staples, and household favourites
            delivered straight to your doorstep.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/shop/products"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#166534] hover:bg-[#F0FDF4] transition-colors"
            >
              <span>Shop All Groceries</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/shop/categories"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <span>Browse Categories</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#17251D]">
            Shop by Category
          </h2>
          <Link
            href="/shop/categories"
            className="text-xs font-semibold text-[#16A34A] hover:underline"
          >
            View all →
          </Link>
        </div>
        <div className="flex overflow-x-auto gap-2.5 pb-2 sm:grid sm:grid-cols-5 lg:grid-cols-9 sm:overflow-visible">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop/products?categoryId=${cat.id}`}
              className="shrink-0 w-24 sm:w-auto rounded-2xl border border-slate-200 bg-white p-3 text-center hover:border-[#16A34A] hover:bg-[#F0FDF4] transition-colors"
            >
              <div className="mx-auto mb-2 h-10 w-10 rounded-xl bg-[#F0FDF4] text-[#166534] flex items-center justify-center font-bold text-sm">
                {cat.name.slice(0, 2).toUpperCase()}
              </div>
              <p className="text-xs font-semibold text-[#17251D] line-clamp-2">
                {cat.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Bestsellers */}
      {bestsellers.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#16A34A]" />
            <h2 className="text-lg font-bold text-[#17251D]">Best Sellers</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {bestsellers.slice(0, 10).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Offers & Discounts */}
      {offers.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-[#16A34A]" />
            <h2 className="text-lg font-bold text-[#17251D]">
              Offers &amp; Discounts
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {offers.slice(0, 10).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Added / Popular */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#17251D]">
            {featured.length > 0 ? "Popular & Recently Added" : "All Products"}
          </h2>
          <Link
            href="/shop/products"
            className="text-xs font-semibold text-[#16A34A] hover:underline"
          >
            See all →
          </Link>
        </div>
        {products.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            {isSupabaseServerConfigured()
              ? "No active products available yet."
              : "Connect Supabase in .env.local and run migrations to load products."}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {products.slice(0, 10).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
      </div>
    </>
  );
}
