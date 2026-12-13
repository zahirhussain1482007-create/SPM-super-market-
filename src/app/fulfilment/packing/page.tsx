"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Printer, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

interface PackingOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  packing_notes: string | null;
  order_items: { id: string; product_name: string; quantity_picked: number; quantity_ordered: number }[];
}

export default function FulfilmentPackingPage() {
  const [orders, setOrders] = useState<PackingOrder[]>([]);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  async function loadPacking() {
    const res = await fetch("/api/fulfilment/orders");
    const data = await res.json();
    const list: PackingOrder[] = (data.orders || []).filter((o: PackingOrder) =>
      ["PACKED", "READY_FOR_DISPATCH", "PICKING"].includes(o.status)
    );
    setOrders(list);
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadPacking());
  }, []);

  async function markReadyForDispatch(orderId: string) {
    await fetch(`/api/fulfilment/orders/${orderId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "READY_FOR_DISPATCH",
        packing_notes: notesMap[orderId] || "",
      }),
    });
    loadPacking();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Packing &amp; Document Printing
        </h1>
        <p className="text-sm text-slate-500">
          Print Packing Slips, GST Invoices, and 4x6 Shipping Labels, then mark
          orders Ready for Dispatch.
        </p>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No orders ready for packing.
          </CardContent>
        </Card>
      ) : (
        orders.map((order) => (
          <Card key={order.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CardTitle className="font-mono">
                    {order.order_number}
                  </CardTitle>
                  <Badge variant="success">{order.status}</Badge>
                </div>
                <span className="font-bold text-[#166534]">
                  {formatINR(order.total_amount)}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Packing notes (e.g. Fragile eggs packed separately)..."
                value={notesMap[order.id] ?? order.packing_notes ?? ""}
                onChange={(e) =>
                  setNotesMap((prev) => ({
                    ...prev,
                    [order.id]: e.target.value,
                  }))
                }
              />
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/fulfilment/print/${order.id}?doc=packing-slip`}
                  target="_blank"
                >
                  <Button size="sm" variant="outline">
                    <Printer className="h-4 w-4" />
                    <span>Print Packing Slip</span>
                  </Button>
                </Link>
                <Link
                  href={`/fulfilment/print/${order.id}?doc=invoice`}
                  target="_blank"
                >
                  <Button size="sm" variant="outline">
                    <Printer className="h-4 w-4" />
                    <span>Print GST Invoice</span>
                  </Button>
                </Link>
                <Link
                  href={`/fulfilment/print/${order.id}?doc=label&size=4x6`}
                  target="_blank"
                >
                  <Button size="sm" variant="outline">
                    <Printer className="h-4 w-4" />
                    <span>Print 4x6 Shipping Label</span>
                  </Button>
                </Link>
                {order.status !== "READY_FOR_DISPATCH" && (
                  <Button
                    size="sm"
                    onClick={() => markReadyForDispatch(order.id)}
                  >
                    <Truck className="h-4 w-4" />
                    <span>Mark Ready for Dispatch</span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
