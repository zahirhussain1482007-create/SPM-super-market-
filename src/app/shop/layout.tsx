import React from "react";
import { CartProvider } from "@/context/CartContext";
import { ShopHeader } from "@/components/shop/ShopHeader";
import { ShopMobileNav } from "@/components/shop/ShopMobileNav";
import { MobileFloatingCart } from "@/components/shop/MobileFloatingCart";
import { getCurrentUserWithRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getCurrentUserWithRole();

  return (
    <CartProvider>
      <div className="min-h-screen flex flex-col bg-[#FFF9EF] md:bg-[#F8FAF9] overflow-x-clip">
        <ShopHeader isLoggedIn={Boolean(auth)} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-4 pt-3 pb-36 md:py-6 md:pb-8">
          {children}
        </main>
        <footer className="hidden md:block border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} SPM SUPERMARKET • Fresh Groceries
          Delivered Fast
        </footer>
        <MobileFloatingCart />
        <ShopMobileNav isLoggedIn={Boolean(auth)} />
      </div>
    </CartProvider>
  );
}
