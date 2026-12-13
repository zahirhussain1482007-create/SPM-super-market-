"use client";

import React, { useEffect, useState, use } from "react";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { SpmLogo } from "@/components/brand/SpmLogo";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatINR } from "@/lib/utils";
import type { StoreSettings } from "@/types/database";

interface PrintOrder {
  id: string;
  order_number: string;
  invoice_number: string | null;
  created_at: string;
  subtotal: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  packing_notes: string | null;
  payment_method: string;
  delivery_address_snapshot: {
    recipient_name?: string;
    phone?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  order_items: {
    id: string;
    product_name: string;
    sku: string;
    quantity_ordered: number;
    quantity_picked: number;
    unit_price: number;
    gst_percentage: number;
    tax_amount: number;
    line_total: number;
  }[];
}

export default function PrintDocumentPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const searchParams = useSearchParams();
  const docType = searchParams.get("doc") || "packing-slip";
  const labelSize = searchParams.get("size") || "A4";

  const [order, setOrder] = useState<PrintOrder | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  useEffect(() => {
    async function load() {
      const [ordRes, setRes] = await Promise.all([
        fetch("/api/fulfilment/orders"),
        fetch("/api/admin/settings"),
      ]);
      const [ordData, setData] = await Promise.all([
        ordRes.json(),
        setRes.json(),
      ]);
      const found = (ordData.orders || []).find(
        (o: PrintOrder) => o.id === orderId
      );
      setOrder(found || null);
      setSettings(setData.settings || null);
    }
    load();
  }, [orderId]);

  async function handlePrint() {
    await fetch(`/api/fulfilment/orders/${orderId}/print-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentType: docType, format: labelSize }),
    });
    window.print();
  }

  if (!order) {
    return (
      <div className="p-8 text-sm text-slate-500">
        Loading printable document...
      </div>
    );
  }

  const addr = order.delivery_address_snapshot || {};

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
        <div className="text-sm font-medium">
          Document: <span className="uppercase font-bold">{docType}</span> •
          Format: <span className="uppercase font-bold">{labelSize}</span>
        </div>
        <Button onClick={handlePrint}>
          <Printer className="h-4 w-4" />
          <span>Print Now</span>
        </Button>
      </div>

      {/* 1. PACKING SLIP */}
      {docType === "packing-slip" && (
        <div className="bg-white p-8 rounded-xl border border-slate-200 max-w-3xl mx-auto space-y-6">
          <div className="flex justify-between items-start border-b pb-4">
            <SpmLogo subtitle="PACKING SLIP (NOT A TAX INVOICE)" />
            <div className="text-right text-xs">
              <p className="font-bold text-base font-mono">
                {order.order_number}
              </p>
              <p className="text-slate-500">
                Date: {formatDateTime(order.created_at)}
              </p>
            </div>
          </div>

          <div className="text-sm space-y-1">
            <p className="font-semibold text-xs uppercase text-slate-500">
              Deliver To
            </p>
            <p className="font-bold">{addr.recipient_name}</p>
            <p>{addr.phone}</p>
            <p>
              {addr.address_line1} {addr.address_line2}
            </p>
            <p>
              {addr.city}, {addr.state} - {addr.pincode}
            </p>
          </div>

          <table className="w-full text-sm text-left border-t border-b">
            <thead className="text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="py-2">Product</th>
                <th className="py-2">SKU</th>
                <th className="py-2 text-right">Ordered</th>
                <th className="py-2 text-right">Picked</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {order.order_items.map((it) => (
                <tr key={it.id}>
                  <td className="py-2 font-medium">{it.product_name}</td>
                  <td className="py-2 font-mono text-xs">{it.sku}</td>
                  <td className="py-2 text-right">{it.quantity_ordered}</td>
                  <td className="py-2 text-right font-semibold">
                    {it.quantity_picked || it.quantity_ordered}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {order.packing_notes && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs">
              <span className="font-semibold">Packing Notes: </span>
              {order.packing_notes}
            </div>
          )}
        </div>
      )}

      {/* 2. CUSTOMER TAX INVOICE */}
      {docType === "invoice" && (
        <div className="bg-white p-8 rounded-xl border border-slate-200 max-w-3xl mx-auto space-y-6">
          <div className="flex justify-between items-start border-b pb-4">
            <div>
              <SpmLogo subtitle="TAX INVOICE" />
              <p className="text-xs text-slate-600 mt-2">
                {settings?.business_address || "SPM SUPERMARKET"}
              </p>
              <p className="text-xs text-slate-600">
                GSTIN: <span className="font-mono">{settings?.gstin}</span> •
                Ph: {settings?.contact_number}
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold text-sm font-mono">
                {order.invoice_number || `INV-${order.order_number}`}
              </p>
              <p>Order: {order.order_number}</p>
              <p>Date: {formatDateTime(order.created_at)}</p>
            </div>
          </div>

          <div className="text-xs space-y-1">
            <p className="font-semibold uppercase text-slate-500">Billed To</p>
            <p className="font-bold text-sm">{addr.recipient_name}</p>
            <p>
              {addr.address_line1}, {addr.city} - {addr.pincode}
            </p>
            <p>Phone: {addr.phone}</p>
          </div>

          <table className="w-full text-xs text-left border-t border-b">
            <thead className="uppercase text-slate-500 border-b">
              <tr>
                <th className="py-2">Item</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Rate</th>
                <th className="py-2 text-right">GST %</th>
                <th className="py-2 text-right">Tax</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {order.order_items.map((it) => (
                <tr key={it.id}>
                  <td className="py-2 font-medium">{it.product_name}</td>
                  <td className="py-2 text-right">
                    {it.quantity_picked || it.quantity_ordered}
                  </td>
                  <td className="py-2 text-right">
                    {formatINR(it.unit_price)}
                  </td>
                  <td className="py-2 text-right">{it.gst_percentage}%</td>
                  <td className="py-2 text-right">
                    {formatINR(it.tax_amount)}
                  </td>
                  <td className="py-2 text-right font-semibold">
                    {formatINR(it.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal (Taxable)</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST Included / Tax</span>
                <span>{formatINR(order.tax_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span>{formatINR(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between border-t pt-1.5 font-bold text-sm text-[#166534]">
                <span>Total Payable</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SHIPPING LABEL (4x6 or A4) */}
      {docType === "label" && (
        <div
          className={`bg-white p-6 rounded-xl border-2 border-slate-800 mx-auto space-y-4 ${
            labelSize === "4x6" ? "w-[4in] min-h-[6in]" : "max-w-md"
          }`}
        >
          <div className="flex justify-between items-center border-b-2 border-slate-800 pb-3">
            <SpmLogo compact />
            <div className="text-right">
              <p className="text-xs font-bold uppercase">SPM SUPERMARKET</p>
              <p className="text-[11px] font-mono">{order.payment_method}</p>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] uppercase font-bold text-slate-500">
              Deliver To:
            </p>
            <p className="text-lg font-bold">{addr.recipient_name}</p>
            <p className="text-sm font-medium">{addr.phone}</p>
            <p className="text-sm">
              {addr.address_line1} {addr.address_line2}
            </p>
            <p className="text-base font-bold">
              {addr.city} — {addr.pincode}
            </p>
          </div>

          <div className="border-t-2 border-dashed border-slate-400 pt-4 text-center space-y-1">
            <p className="text-xs text-slate-500">ORDER BARCODE / REF</p>
            <div className="font-mono text-xl font-bold tracking-widest border border-slate-800 py-2">
              *{order.order_number}*
            </div>
            <p className="text-xs font-semibold">
              Amount: {formatINR(order.total_amount)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
