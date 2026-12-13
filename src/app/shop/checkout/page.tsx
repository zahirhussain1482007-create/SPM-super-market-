"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Clock,
  CreditCard,
  MapPin,
  Receipt,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";

export default function ShopCheckoutPage() {
  const router = useRouter();
  const { items, subtotal, totalSavings, clearCart } = useCart();

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [pincode, setPincode] = useState("560001");
  const [deliverySlot, setDeliverySlot] = useState("10:00 AM - 01:00 PM");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "RAZORPAY">("COD");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(
    () => `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const deliveryFee = subtotal >= 499 || subtotal === 0 ? 0 : 25;
  const total = subtotal + deliveryFee;

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          address: {
            recipient_name: recipientName,
            phone,
            address_line1: addressLine1,
            address_line2: addressLine2,
            city,
            state: "Karnataka",
            pincode,
          },
          delivery_slot: deliverySlot,
          customer_notes: notes,
          payment_method: paymentMethod,
          idempotency_key: idempotencyKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order.");
        return;
      }

      clearCart();
      router.push(`/shop/orders?placed=${data.order.order_number}`);
    } finally {
      setPlacing(false);
    }
  }

  return (
    <>
      {/* ==================== MOBILE CHECKOUT VIEW ==================== */}
      <div className="md:hidden space-y-4">
        <header className="flex items-center gap-3 py-1">
          <Link
            href="/shop/cart"
            aria-label="Back to cart"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E7EDE7] text-[#123D2B] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-lg font-extrabold text-[#123D2B]">Checkout</h1>
        </header>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="space-y-4">
          {/* 1. Delivery Address */}
          <section className="rounded-3xl border border-[#E7EDE7] bg-white p-4 space-y-3 shadow-[0_2px_10px_rgba(18,61,43,0.04)]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#123D2B]">
              <MapPin className="h-4 w-4 text-[#159B72]" />
              <span>1. Delivery Address</span>
            </div>
            <div className="space-y-2.5">
              <Input
                required
                placeholder="Recipient Full Name *"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="h-11 rounded-xl border-[#E7EDE7]"
              />
              <Input
                required
                placeholder="Mobile Number *"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 rounded-xl border-[#E7EDE7]"
              />
              <Input
                required
                placeholder="House / Flat / Street *"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                className="h-11 rounded-xl border-[#E7EDE7]"
              />
              <Input
                placeholder="Landmark / Area (optional)"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                className="h-11 rounded-xl border-[#E7EDE7]"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  required
                  placeholder="City *"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-11 rounded-xl border-[#E7EDE7]"
                />
                <Input
                  required
                  placeholder="PIN Code *"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="h-11 rounded-xl border-[#E7EDE7]"
                />
              </div>
            </div>
          </section>

          {/* 2. Delivery Method / Slot */}
          <section className="rounded-3xl border border-[#E7EDE7] bg-white p-4 space-y-3 shadow-[0_2px_10px_rgba(18,61,43,0.04)]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#123D2B]">
              <Clock className="h-4 w-4 text-[#159B72]" />
              <span>2. Delivery Slot</span>
            </div>
            <select
              value={deliverySlot}
              onChange={(e) => setDeliverySlot(e.target.value)}
              className="flex h-11 w-full rounded-xl border border-[#E7EDE7] bg-[#F0F8F2] px-3 text-sm font-semibold text-[#123D2B]"
            >
              <option>08:00 AM - 10:00 AM</option>
              <option>10:00 AM - 01:00 PM</option>
              <option>04:00 PM - 07:00 PM</option>
              <option>07:00 PM - 09:30 PM</option>
            </select>
            <Input
              placeholder="Delivery note (e.g. Ring bell twice)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-11 rounded-xl border-[#E7EDE7]"
            />
          </section>

          {/* 3. Payment Method (Supported by backend) */}
          <section className="rounded-3xl border border-[#E7EDE7] bg-white p-4 space-y-3 shadow-[0_2px_10px_rgba(18,61,43,0.04)]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#123D2B]">
              <Banknote className="h-4 w-4 text-[#159B72]" />
              <span>3. Payment Method</span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border-2 border-[#159B72] bg-[#F0F8F2] p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#159B72] text-white">
                <Banknote className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#123D2B]">
                  Cash on Delivery (COD)
                </p>
                <p className="text-xs text-[#738078]">
                  Pay cash or UPI upon doorstep delivery
                </p>
              </div>
            </div>
          </section>

          {/* 4. Order Summary */}
          <section className="rounded-3xl border border-[#E7EDE7] bg-white p-4 space-y-2.5 text-sm shadow-[0_2px_10px_rgba(18,61,43,0.04)]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#123D2B]">
              <Receipt className="h-4 w-4 text-[#159B72]" />
              <span>4. Order Summary ({items.length} items)</span>
            </div>
            <div className="divide-y divide-[#F0F8F2] text-xs">
              {items.map((it) => (
                <div
                  key={it.productId}
                  className="py-2 flex justify-between gap-2"
                >
                  <span className="text-[#17251D] truncate">
                    {it.name} × {it.quantity}
                  </span>
                  <span className="font-semibold text-[#123D2B] shrink-0">
                    {formatINR(it.sellingPrice * it.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-[#E7EDE7] pt-2.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-[#738078]">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {totalSavings > 0 && (
                <div className="flex justify-between text-[#159B72] font-semibold">
                  <span>Discounts</span>
                  <span>− {formatINR(totalSavings)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#738078]">
                <span>Delivery Charge</span>
                <span>
                  {deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#123D2B] pt-1.5">
                <span>Total Payable</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>
          </section>

          {/* 5. Place Order */}
          <button
            type="submit"
            disabled={placing || items.length === 0}
            className="flex h-13 w-full items-center justify-center rounded-2xl bg-[#159B72] text-white font-bold text-sm shadow-[0_8px_20px_rgba(21,155,114,0.35)] disabled:opacity-50 active:scale-[0.98] transition-transform"
          >
            {placing
              ? "Placing Order..."
              : `Place Order • ${formatINR(total)}`}
          </button>
        </form>
      </div>

      {/* ==================== DESKTOP CHECKOUT VIEW (PRESERVED) ==================== */}
      <div className="hidden md:block space-y-6">
        <h1 className="text-2xl font-bold text-[#17251D]">Checkout</h1>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Delivery Address</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Recipient Name *
                    </label>
                    <Input
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Mobile Number *
                    </label>
                    <Input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    House / Flat / Street *
                  </label>
                  <Input
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Landmark / Area
                    </label>
                    <Input
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      City *
                    </label>
                    <Input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      PIN Code *
                    </label>
                    <Input
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Delivery Slot
                    </label>
                    <select
                      value={deliverySlot}
                      onChange={(e) => setDeliverySlot(e.target.value)}
                      className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option>08:00 AM - 10:00 AM</option>
                      <option>10:00 AM - 01:00 PM</option>
                      <option>04:00 PM - 07:00 PM</option>
                      <option>07:00 PM - 09:30 PM</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Delivery Instructions
                    </label>
                    <Input
                      placeholder="Call on arrival..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left cursor-pointer ${
                    paymentMethod === "COD"
                      ? "border-[#16A34A] bg-[#F0FDF4]"
                      : "border-slate-200"
                  }`}
                >
                  <Banknote className="h-5 w-5 text-[#16A34A]" />
                  <div>
                    <p className="font-semibold text-sm">Cash on Delivery</p>
                    <p className="text-xs text-slate-500">
                      Pay cash or UPI at doorstep
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  disabled
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left opacity-50 cursor-not-allowed"
                >
                  <CreditCard className="h-5 w-5 text-slate-400" />
                  <div>
                    <p className="font-semibold text-sm">
                      Razorpay Online (Coming Soon)
                    </p>
                    <p className="text-xs text-slate-500">
                      UPI / Cards / Netbanking
                    </p>
                  </div>
                </button>
              </CardContent>
            </Card>
          </div>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Order Summary ({items.length} items)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Delivery Fee</span>
                <span>
                  {deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-base text-[#166534]">
                <span>Total Payable</span>
                <span>{formatINR(total)}</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Final prices and stock are verified on the server upon order
                placement.
              </p>
              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={placing || items.length === 0}
              >
                {placing ? "Placing Order..." : "Place Order (COD)"}
              </Button>
            </CardContent>
          </Card>
        </form>
      </div>
    </>
  );
}
