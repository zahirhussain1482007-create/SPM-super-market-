import React from "react";
import Link from "next/link";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { ProductCard } from "@/components/shop/ProductCard";
import { MobileProductsView } from "@/components/shop/MobileProductsView";
import type { Category, Product } from "@/types/database";

export default async function ShopProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoryId?: string }>;
}) {
  const { q, categoryId } = await searchParams;
  let categories: Category[] = [];
  let products: Product[] = [];

  if (isSupabaseServerConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { data: cats } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    categories = (cats as Category[]) || [];

    let query = supabase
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
      .order("name", { ascending: true });

    if (q) {
      query = query.or(`name.ilike.%${q}%,brand.ilike.%${q}%`);
    }
    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }

    const { data: prods } = await query;
    products = (prods as Product[]) || [];
  }

  return (
    <>
      <MobileProductsView
        categories={categories}
        products={products}
        initialQuery={q}
        activeCategoryId={categoryId}
      />
      <div className="hidden md:block space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#17251D]">
            {q ? `Results for "${q}"` : "All Groceries"}
          </h1>
          <p className="text-sm text-slate-500">
            {products.length} products available
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/shop/products"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
              !categoryId
                ? "bg-[#166534] text-white border-[#166534]"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            All
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/shop/products?categoryId=${c.id}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                categoryId === c.id
                  ? "bg-[#166534] text-white border-[#166534]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-[#F0FDF4]"
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No matching products found.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
      </div>
    </>
  );
}
