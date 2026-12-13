"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Package,
  RotateCcw,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatINR } from "@/lib/utils";

interface CustomerOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
  order_items: {
    id: string;
    product_id: string;
    product_name: string;
    unit: string | null;
    quantity_ordered: number;
    unit_price: number;
    mrp: number;
  }[];
}

function getMobileStatusInfo(status: string): {
  label: string;
  className: string;
} {
  switch (status) {
    case "NEW_ORDER":
      return { label: "Placed", className: "bg-[#E1F2E8] text-[#123D2B]" };
    case "ACCEPTED":
    case "PICKING":
    case "PARTIALLY_AVAILABLE":
      return { label: "Processing", className: "bg-amber-50 text-amber-700" };
    case "PACKED":
    case "READY_FOR_DISPATCH":
      return { label: "Packed", className: "bg-sky-50 text-sky-700" };
    case "OUT_FOR_DELIVERY":
      return {
        label: "Out for Delivery",
        className: "bg-indigo-50 text-indigo-700",
      };
    case "DELIVERED":
      return { label: "Delivered", className: "bg-[#E5F4E9] text-[#159B72]" };
    case "CANCELLED":
      return { label: "Cancelled", className: "bg-red-50 text-red-600" };
    default:
      return { label: status, className: "bg-[#F0F8F2] text-[#17251D]" };
  }
}

function OrdersContent() {
  const searchParams = useSearchParams();
  const placedOrder = searchParams.get("placed");
  const { addItem } = useCart();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/orders");
        if (res.ok) {
          const data = await res.json();
          setOrders(data.orders || []);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function handleReorder(order: CustomerOrder) {
    for (const item of order.order_items) {
      addItem(
        {
          productId: item.product_id,
          name: item.product_name,
          unit: item.unit || "1 pc",
          sellingPrice: Number(item.unit_price),
          mrp: Number(item.mrp),
          imageUrl: null,
        },
        item.quantity_ordered
      );
    }
  }

  return (
    <>
      {/* ==================== MOBILE ORDERS VIEW ==================== */}
      <div className="md:hidden space-y-4">
        <header className="flex items-center gap-3 py-1">
          <Link
            href="/shop"
            aria-label="Back to Home"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#E7EDE7] text-[#123D2B] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-lg font-extrabold text-[#123D2B]">My Orders</h1>
        </header>

        {placedOrder && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#159B72]/30 bg-[#E1F2E8] p-3.5 text-xs font-semibold text-[#123D2B]">
            <CheckCircle2 className="h-5 w-5 text-[#159B72] shrink-0" />
            <span>
              Order <strong className="font-mono">{placedOrder}</strong> placed!
              We are preparing your groceries.
            </span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 rounded-3xl bg-white border border-[#E7EDE7] animate-pulse"
              />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-[#E7EDE7] bg-white p-10 text-center space-y-3">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E1F2E8] text-[#123D2B]">
              <Package className="h-8 w-8" />
            </div>
            <p className="text-base font-bold text-[#123D2B]">No orders yet</p>
            <p className="text-xs text-[#738078]">
              Your grocery orders and live delivery updates will appear here.
            </p>
            <Link
              href="/shop/products"
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-[#159B72] px-6 text-xs font-bold text-white"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const st = getMobileStatusInfo(order.status);
              return (
                <div
                  key={order.id}
                  className="rounded-3xl border border-[#E7EDE7] bg-white p-4 space-y-3 shadow-[0_2px_10px_rgba(18,61,43,0.04)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-sm font-extrabold text-[#123D2B]">
                        {order.order_number}
                      </p>
                      <p className="text-[11px] text-[#738078] mt-0.5">
                        {formatDateTime(order.created_at)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${st.className}`}
                    >
                      {st.label}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#F0F8F2] p-3 space-y-1 text-xs text-[#17251D]">
                    {order.order_items.slice(0, 3).map((it) => (
                      <div key={it.id} className="flex justify-between gap-2">
                        <span className="truncate">
                          {it.product_name} × {it.quantity_ordered}
                        </span>
                        <span className="font-semibold shrink-0">
                          {formatINR(it.unit_price * it.quantity_ordered)}
                        </span>
                      </div>
                    ))}
                    {order.order_items.length > 3 && (
                      <p className="text-[11px] text-[#738078]">
                        +{order.order_items.length - 3} more items
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="text-[11px] text-[#738078]">
                        {order.payment_method} • {order.payment_status}
                      </p>
                      <p className="text-base font-extrabold text-[#123D2B]">
                        {formatINR(order.total_amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReorder(order)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E1F2E8] px-3.5 text-xs font-bold text-[#123D2B] active:scale-95 transition-transform"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reorder</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ==================== DESKTOP ORDERS VIEW (PRESERVED) ==================== */}
      <div className="hidden md:block space-y-6">
        <h1 className="text-2xl font-bold text-[#17251D]">My Orders</h1>

        {placedOrder && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-[#F0FDF4] p-4 text-sm text-[#166534]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>
              Order <strong className="font-mono">{placedOrder}</strong> placed
              successfully! Track its progress below.
            </span>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading your orders...</p>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-slate-500">
              You haven&apos;t placed any orders yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CardTitle className="font-mono">
                        {order.order_number}
                      </CardTitle>
                      <Badge
                        variant={
                          order.status === "DELIVERED"
                            ? "success"
                            : order.status === "CANCELLED"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {order.status}
                      </Badge>
                    </div>
                    <span className="font-bold text-[#166534]">
                      {formatINR(order.total_amount)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Placed on {formatDateTime(order.created_at)} •{" "}
                    {order.payment_method} ({order.payment_status})
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-xs text-slate-600 space-y-1">
                    {order.order_items.map((it) => (
                      <div key={it.id} className="flex justify-between">
                        <span>
                          {it.product_name} × {it.quantity_ordered}
                        </span>
                        <span>
                          {formatINR(it.unit_price * it.quantity_ordered)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReorder(order)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reorder Items</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function ShopOrdersPage() {
  return (
    <Suspense
      fallback={<div className="text-sm text-slate-500">Loading...</div>}
    >
      <OrdersContent />
    </Suspense>
  );
}
