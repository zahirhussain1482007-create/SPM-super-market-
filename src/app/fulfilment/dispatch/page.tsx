"use client";

import React, { useEffect, useState } from "react";
import { Truck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

interface DispatchOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  payment_method: string;
  delivery_address_snapshot: {
    recipient_name?: string;
    phone?: string;
    address_line1?: string;
    pincode?: string;
  };
}

export default function FulfilmentDispatchPage() {
  const [orders, setOrders] = useState<DispatchOrder[]>([]);
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");

  async function loadDispatch() {
    const res = await fetch("/api/fulfilment/orders");
    const data = await res.json();
    const list: DispatchOrder[] = (data.orders || []).filter(
      (o: DispatchOrder) =>
        ["READY_FOR_DISPATCH", "OUT_FOR_DELIVERY"].includes(o.status)
    );
    setOrders(list);
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadDispatch());
  }, []);

  async function updateDispatch(orderId: string, status: string) {
    await fetch(`/api/fulfilment/orders/${orderId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        driver_name: driverName,
        driver_phone: driverPhone,
      }),
    });
    loadDispatch();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Dispatch &amp; Delivery Tracking
        </h1>
        <p className="text-sm text-slate-500">
          Assign delivery riders, dispatch orders, and confirm doorstep
          delivery.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Delivery Rider Details (Optional)</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            placeholder="Driver / Rider Name"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
          <Input
            placeholder="Driver Phone"
            value={driverPhone}
            onChange={(e) => setDriverPhone(e.target.value)}
          />
        </CardContent>
      </Card>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No orders waiting for dispatch.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold">
                      {order.order_number}
                    </span>
                    <Badge variant="warning">{order.status}</Badge>
                    <Badge variant="neutral">{order.payment_method}</Badge>
                  </div>
                  <p className="text-sm text-slate-700">
                    {order.delivery_address_snapshot?.recipient_name} •{" "}
                    {order.delivery_address_snapshot?.phone}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.delivery_address_snapshot?.address_line1} (
                    {order.delivery_address_snapshot?.pincode}) •{" "}
                    {formatINR(order.total_amount)}
                  </p>
                </div>

                <div className="flex gap-2">
                  {order.status === "READY_FOR_DISPATCH" && (
                    <Button
                      size="sm"
                      onClick={() =>
                        updateDispatch(order.id, "OUT_FOR_DELIVERY")
                      }
                    >
                      <Truck className="h-4 w-4" />
                      <span>Out for Delivery</span>
                    </Button>
                  )}
                  {order.status === "OUT_FOR_DELIVERY" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => updateDispatch(order.id, "DELIVERED")}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Mark Delivered</span>
                    </Button>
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
