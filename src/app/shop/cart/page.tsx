"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingBasket,
  Trash2,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatINR } from "@/lib/utils";

export default function ShopCartPage() {
  const { items, updateQty, subtotal, totalItems, totalSavings, clearCart } =
    useCart();
  const deliveryFee = subtotal >= 499 || subtotal === 0 ? 0 : 25;
  const total = subtotal + deliveryFee;

  if (items.length === 0) {
    return (
      <>
        {/* Mobile Empty Cart */}
        <div className="md:hidden flex flex-col items-center justify-center py-16 px-4 text-center space-y-4">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#E1F2E8] text-[#123D2B] shadow-sm">
            <ShoppingBasket className="h-12 w-12" strokeWidth={1.7} />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-[#123D2B]">
              Your cart is waiting!
            </h1>
            <p className="text-sm text-[#738078] max-w-xs">
              Fill your basket with fresh fruits, vegetables, dairy, and daily
              groceries.
            </p>
          </div>
          <Link
            href="/shop/products"
            className="inline-flex h-12 items-center justify-center rounded-2xl bg-[#159B72] px-7 text-sm font-bold text-white shadow-[0_6px_16px_rgba(21,155,114,0.3)] active:scale-95 transition-transform"
          >
            Explore Products
          </Link>
        </div>

        {/* Desktop Empty Cart (Preserved) */}
        <div className="hidden md:block max-w-lg mx-auto py-16 text-center space-y-4">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-bold text-[#17251D]">
            Your cart is empty
          </h1>
          <p className="text-sm text-slate-500">
            Add fresh groceries from SPM SUPERMARKET to get started.
          </p>
          <Link href="/shop/products">
            <Button>Browse Groceries</Button>
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      {/* ==================== MOBILE CART VIEW ==================== */}
      <div className="md:hidden space-y-4">
        <header className="flex items-center justify-between py-1">
          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              aria-label="Back to Home"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E7EDE7] text-[#123D2B] active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-lg font-extrabold text-[#123D2B] leading-tight">
                My Cart
              </h1>
              <p className="text-xs text-[#738078]">
                {totalItems} {totalItems === 1 ? "item" : "items"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 active:scale-95"
          >
            Clear
          </button>
        </header>

        {/* Cart Items */}
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.productId}
              className="flex items-center gap-3 rounded-2xl border border-[#E7EDE7] bg-white p-3 shadow-[0_2px_10px_rgba(18,61,43,0.04)]"
            >
              <div className="h-16 w-16 shrink-0 rounded-xl bg-[#F0F8F2] overflow-hidden border border-[#E7EDE7] flex items-center justify-center">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ShoppingBag className="h-6 w-6 text-[#176B4A]/40" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#17251D] line-clamp-1">
                    {item.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => updateQty(item.productId, 0)}
                    aria-label={`Remove ${item.name}`}
                    className="p-1 text-[#738078] active:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-[#738078]">{item.unit}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#123D2B]">
                    {formatINR(item.sellingPrice * item.quantity)}
                  </span>
                  <div className="inline-flex items-center rounded-full bg-[#F0F8F2] border border-[#E7EDE7] h-8 px-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(item.productId, item.quantity - 1)
                      }
                      aria-label="Decrease quantity"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#123D2B] active:bg-[#E1F2E8]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-2 text-xs font-bold text-[#123D2B]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(item.productId, item.quantity + 1)
                      }
                      aria-label="Increase quantity"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#123D2B] active:bg-[#E1F2E8]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bill Summary */}
        <div className="rounded-3xl border border-[#E7EDE7] bg-white p-4 space-y-2.5 text-sm shadow-[0_2px_10px_rgba(18,61,43,0.04)]">
          <h2 className="text-sm font-bold text-[#123D2B] pb-1">
            Bill Summary
          </h2>
          <div className="flex justify-between text-[#738078]">
            <span>Subtotal</span>
            <span className="font-semibold text-[#17251D]">
              {formatINR(subtotal)}
            </span>
          </div>
          {totalSavings > 0 && (
            <div className="flex justify-between text-[#159B72]">
              <span>You Save</span>
              <span className="font-bold">− {formatINR(totalSavings)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#738078]">
            <span>Delivery Fee</span>
            <span className="font-semibold text-[#17251D]">
              {deliveryFee === 0 ? (
                <span className="text-[#159B72] font-bold">FREE</span>
              ) : (
                formatINR(deliveryFee)
              )}
            </span>
          </div>
          {subtotal < 499 && (
            <div className="rounded-xl bg-[#E1F2E8] px-3 py-2 text-xs font-semibold text-[#123D2B]">
              Add {formatINR(499 - subtotal)} more for FREE delivery!
            </div>
          )}
          <div className="border-t border-[#E7EDE7] pt-3 flex justify-between text-base font-extrabold text-[#123D2B]">
            <span>Total</span>
            <span>{formatINR(total)}</span>
          </div>
        </div>

        {/* Proceed to Checkout CTA */}
        <Link
          href="/shop/checkout"
          className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#159B72] text-white font-bold text-sm shadow-[0_8px_20px_rgba(21,155,114,0.32)] active:scale-[0.98] transition-transform"
        >
          <span>Proceed to Checkout • {formatINR(total)}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* ==================== DESKTOP CART VIEW (PRESERVED) ==================== */}
      <div className="hidden md:block space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-[#17251D]">Shopping Cart</h1>
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-[#DC2626] hover:underline"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardContent className="divide-y divide-slate-100 p-4">
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-14 w-14 rounded-xl bg-[#F8FAF9] overflow-hidden shrink-0 flex items-center justify-center border border-slate-100">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ShoppingBag className="h-6 w-6 text-slate-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#17251D] truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.unit} • {formatINR(item.sellingPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="inline-flex items-center rounded-xl border border-[#16A34A] bg-[#F0FDF4] text-[#166534] h-8">
                      <button
                        type="button"
                        onClick={() =>
                          updateQty(item.productId, item.quantity - 1)
                        }
                        className="px-2 h-full cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2 text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQty(item.productId, item.quantity + 1)
                        }
                        className="px-2 h-full cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="w-20 text-right font-semibold text-sm">
                      {formatINR(item.sellingPrice * item.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, 0)}
                      className="text-slate-400 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Bill Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Items Subtotal</span>
                <span className="font-medium">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Delivery Fee</span>
                <span className="font-medium">
                  {deliveryFee === 0 ? (
                    <span className="text-[#16A34A]">FREE</span>
                  ) : (
                    formatINR(deliveryFee)
                  )}
                </span>
              </div>
              {subtotal < 499 && (
                <p className="text-xs text-[#166534] bg-[#F0FDF4] p-2.5 rounded-xl">
                  Add {formatINR(499 - subtotal)} more for FREE delivery!
                </p>
              )}
              <div className="border-t pt-3 flex justify-between text-base font-bold text-[#17251D]">
                <span>To Pay</span>
                <span>{formatINR(total)}</span>
              </div>
              <Link href="/shop/checkout" className="block pt-2">
                <Button className="w-full" size="lg">
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
