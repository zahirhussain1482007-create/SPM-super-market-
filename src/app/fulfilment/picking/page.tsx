"use client";

import React, { useEffect, useState } from "react";
import { Barcode, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface OrderItemRow {
  id: string;
  product_name: string;
  sku: string;
  barcode: string | null;
  unit: string | null;
  quantity_ordered: number;
  quantity_picked: number;
  is_unavailable: boolean;
  substitution_note: string | null;
}

interface PickingOrder {
  id: string;
  order_number: string;
  status: string;
  order_items: OrderItemRow[];
}

export default function FulfilmentPickingPage() {
  const [orders, setOrders] = useState<PickingOrder[]>([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [scanMsg, setScanMsg] = useState<string | null>(null);

  async function loadPicking() {
    const res = await fetch("/api/fulfilment/orders");
    const data = await res.json();
    const list: PickingOrder[] = (data.orders || []).filter(
      (o: PickingOrder) =>
        ["ACCEPTED", "PICKING", "PARTIALLY_AVAILABLE"].includes(o.status)
    );
    setOrders(list);
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadPicking());
  }, []);

  function updateLocalItem(
    orderId: string,
    itemId: string,
    patch: Partial<OrderItemRow>
  ) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id !== orderId
          ? o
          : {
              ...o,
              order_items: o.order_items.map((it) =>
                it.id === itemId ? { ...it, ...patch } : it
              ),
            }
      )
    );
  }

  function handleBarcodeScan(orderId: string) {
    const code = barcodeInput.trim();
    if (!code) return;
    const order = orders.find((o) => o.id === orderId);
    const match = order?.order_items.find(
      (it) => it.barcode === code || it.sku === code
    );
    if (match) {
      updateLocalItem(orderId, match.id, {
        quantity_picked: match.quantity_ordered,
        is_unavailable: false,
      });
      setScanMsg(`Verified "${match.product_name}" (${code}).`);
      setBarcodeInput("");
    } else {
      setScanMsg(`No item in order ${order?.order_number} matches "${code}".`);
    }
  }

  async function saveAndCompletePicking(order: PickingOrder) {
    await fetch(`/api/fulfilment/orders/${order.id}/pick`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: order.order_items.map((it) => ({
          id: it.id,
          quantity_picked: it.quantity_picked,
          is_unavailable: it.is_unavailable,
          substitution_note: it.substitution_note,
        })),
      }),
    });

    const hasUnavailable = order.order_items.some((it) => it.is_unavailable);
    await fetch(`/api/fulfilment/orders/${order.id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: hasUnavailable ? "PARTIALLY_AVAILABLE" : "PACKED",
        notes: hasUnavailable
          ? "Some items marked unavailable; customer approval needed"
          : "All items picked and packed",
      }),
    });

    loadPicking();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">Picking Checklist</h1>
        <p className="text-sm text-slate-500">
          Scan barcodes or tick off picked quantities, mark unavailable items,
          and move orders to packing.
        </p>
      </div>

      {scanMsg && (
        <div className="rounded-xl border border-[#16A34A]/20 bg-[#F0FDF4] px-4 py-2.5 text-sm text-[#166534]">
          {scanMsg}
        </div>
      )}

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No orders currently in Picking queue.
          </CardContent>
        </Card>
      ) : (
        orders.map((order) => (
          <Card key={order.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CardTitle className="font-mono">
                    {order.order_number}
                  </CardTitle>
                  <Badge variant="warning">{order.status}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Barcode className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                    <Input
                      placeholder="Scan barcode / SKU..."
                      className="pl-9 w-56"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleBarcodeScan(order.id);
                        }
                      }}
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleBarcodeScan(order.id)}
                  >
                    Verify
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-slate-100">
                {order.order_items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-medium text-sm text-[#17251D]">
                        {item.product_name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        SKU: {item.sku} • Barcode: {item.barcode || "—"} • Ordered:{" "}
                        {item.quantity_ordered} ({item.unit || "unit"})
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={item.quantity_ordered}
                        className="w-20 h-9"
                        value={item.quantity_picked}
                        onChange={(e) =>
                          updateLocalItem(order.id, item.id, {
                            quantity_picked: Number(e.target.value),
                          })
                        }
                      />
                      <Button
                        size="sm"
                        variant={
                          item.quantity_picked === item.quantity_ordered &&
                          !item.is_unavailable
                            ? "primary"
                            : "outline"
                        }
                        onClick={() =>
                          updateLocalItem(order.id, item.id, {
                            quantity_picked: item.quantity_ordered,
                            is_unavailable: false,
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Picked</span>
                      </Button>
                      <Button
                        size="sm"
                        variant={item.is_unavailable ? "danger" : "outline"}
                        onClick={() =>
                          updateLocalItem(order.id, item.id, {
                            is_unavailable: !item.is_unavailable,
                            quantity_picked: 0,
                          })
                        }
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Unavailable</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={() => saveAndCompletePicking(order)}>
                  Save Picking &amp; Complete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
