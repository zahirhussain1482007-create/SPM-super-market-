import Link from "next/link";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { MobileCategoriesView } from "@/components/shop/MobileCategoriesView";
import type { Category } from "@/types/database";

export default async function ShopCategoriesPage() {
  let categories: Category[] = [];
  const countsByCategory: Record<string, number> = {};
  if (isSupabaseServerConfigured()) {
    const supabase = await createServerSupabaseClient();
    const [{ data }, { data: prodRows }] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("products")
        .select("category_id")
        .eq("is_active", true)
        .eq("is_ecommerce_visible", true),
    ]);
    categories = (data as Category[]) || [];
    for (const p of prodRows || []) {
      if (p.category_id) {
        countsByCategory[p.category_id] =
          (countsByCategory[p.category_id] || 0) + 1;
      }
    }
  }

  return (
    <>
      <MobileCategoriesView
        categories={categories}
        countsByCategory={countsByCategory}
      />
      <div className="hidden md:block space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Grocery Categories
        </h1>
        <p className="text-sm text-slate-500">
          Explore fresh aisles across SPM SUPERMARKET.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/shop/products?categoryId=${cat.id}`}
            className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#16A34A] hover:bg-[#F0FDF4]/60 transition-colors flex items-center gap-4"
          >
            <div className="h-12 w-12 rounded-xl bg-[#F0FDF4] text-[#166534] flex items-center justify-center font-bold">
              {cat.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="font-semibold text-[#17251D]">{cat.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {cat.description || "Browse products"}
              </p>
            </div>
          </Link>
        ))}
      </div>
      </div>
    </>
  );
}
