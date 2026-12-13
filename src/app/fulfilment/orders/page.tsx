"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Play, XCircle, Phone, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatINR } from "@/lib/utils";

interface FulfilmentOrder {
  id: string;
  order_number: string;
  status: string;
  payment_method: string;
  payment_status: string;
  total_amount: number;
  delivery_slot: string | null;
  delivery_address_snapshot: {
    recipient_name?: string;
    phone?: string;
    address_line1?: string;
    city?: string;
    pincode?: string;
  };
  created_at: string;
  customer?: { full_name: string; phone: string | null };
  order_items?: {
    id: string;
    product_name: string;
    quantity_ordered: number;
    unit: string | null;
  }[];
}

export default function FulfilmentOrdersPage() {
  const [orders, setOrders] = useState<FulfilmentOrder[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadOrders() {
    setLoading(true);
    try {
      const res = await fetch("/api/fulfilment/orders");
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadOrders());
  }, []);

  async function updateStatus(orderId: string, status: string) {
    const res = await fetch(`/api/fulfilment/orders/${orderId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      loadOrders();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Incoming Online Orders
        </h1>
        <p className="text-sm text-slate-500">
          Accept new customer orders and move them into picking.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading orders...</p>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No online orders yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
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
                    <Badge variant="neutral">
                      {order.payment_method} • {order.payment_status}
                    </Badge>
                  </div>
                  <span className="text-lg font-bold text-[#166534]">
                    {formatINR(order.total_amount)}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600 bg-[#F8FAF9] p-3 rounded-xl border border-slate-100">
                  <div className="space-y-1">
                    <p className="font-semibold text-[#17251D]">
                      {order.delivery_address_snapshot?.recipient_name ||
                        order.customer?.full_name}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#16A34A]" />
                      {order.delivery_address_snapshot?.phone ||
                        order.customer?.phone ||
                        "—"}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                      {order.delivery_address_snapshot?.address_line1},{" "}
                      {order.delivery_address_snapshot?.city}{" "}
                      {order.delivery_address_snapshot?.pincode}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p>
                      <span className="text-slate-400">Placed:</span>{" "}
                      {formatDateTime(order.created_at)}
                    </p>
                    <p>
                      <span className="text-slate-400">Slot:</span>{" "}
                      {order.delivery_slot || "Standard Delivery"}
                    </p>
                    <p>
                      <span className="text-slate-400">Items:</span>{" "}
                      {order.order_items?.length || 0} line items
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {order.status === "NEW_ORDER" && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => updateStatus(order.id, "ACCEPTED")}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Accept Order</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => updateStatus(order.id, "CANCELLED")}
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Cancel Order</span>
                      </Button>
                    </>
                  )}
                  {order.status === "ACCEPTED" && (
                    <Button
                      size="sm"
                      onClick={() => updateStatus(order.id, "PICKING")}
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Picking</span>
                    </Button>
                  )}
                  {(order.status === "PICKING" ||
                    order.status === "PARTIALLY_AVAILABLE") && (
                    <Link href="/fulfilment/picking">
                      <Button size="sm" variant="secondary">
                        Open Picking Checklist →
                      </Button>
                    </Link>
                  )}
                  {["PACKED", "READY_FOR_DISPATCH"].includes(order.status) && (
                    <Link href={`/fulfilment/print/${order.id}?doc=packing-slip`}>
                      <Button size="sm" variant="outline">
                        Print Documents
                      </Button>
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
