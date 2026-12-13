"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Send,
  Save,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime, formatINR } from "@/lib/utils";
import type { Grn, Product, Supplier } from "@/types/database";

interface ManualItemRow {
  product_id: string;
  barcode: string;
  sku: string;
  product_name: string;
  unit: string;
  quantity_received: number;
  quantity_accepted: number;
  quantity_rejected: number;
  purchase_rate: number;
  mrp: number;
  selling_price: number;
  gst_percentage: number;
  batch_number: string;
  expiry_date: string;
  remarks: string;
}

const emptyItem = (): ManualItemRow => ({
  product_id: "",
  barcode: "",
  sku: "",
  product_name: "",
  unit: "1 pc",
  quantity_received: 1,
  quantity_accepted: 1,
  quantity_rejected: 0,
  purchase_rate: 0,
  mrp: 0,
  selling_price: 0,
  gst_percentage: 0,
  batch_number: "",
  expiry_date: "",
  remarks: "",
});

export default function StaffManualGrnPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [grns, setGrns] = useState<Grn[]>([]);
  const [gfSync, setGfSync] = useState<{
    enabled: boolean;
    configured: boolean;
    lastSync: { sync_type: string; status: string; created_at: string; records_processed: number } | null;
  }>({ enabled: false, configured: false, lastSync: null });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [grnNumber, setGrnNumber] = useState(
    `GRN-${new Date().getFullYear()}-0001`
  );
  const [supplierId, setSupplierId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(today);
  const [receivedDate, setReceivedDate] = useState(today);
  const [remarks, setRemarks] = useState("");
  const [items, setItems] = useState<ManualItemRow[]>([emptyItem()]);

  async function loadData() {
    setLoading(true);
    try {
      const [supRes, prodRes, grnRes, gfRes] = await Promise.all([
        fetch("/api/suppliers"),
        fetch("/api/products"),
        fetch("/api/grn"),
        fetch("/api/integrations/gofrugal/sync"),
      ]);
      const [supData, prodData, grnData, gfData] = await Promise.all([
        supRes.json(),
        prodRes.json(),
        grnRes.json(),
        gfRes.ok ? gfRes.json() : Promise.resolve({ logs: [] }),
      ]);
      setSuppliers(supData.suppliers || []);
      setProducts(prodData.products || []);
      setGrns(grnData.grns || []);
      setGfSync({
        enabled: Boolean(gfData.enabled),
        configured: Boolean(gfData.configured),
        lastSync: gfData.logs?.[0] || null,
      });
      if (supData.suppliers?.length && !supplierId) {
        setSupplierId(supData.suppliers[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSelectProduct(index: number, prodId: string) {
    const prod = products.find((p) => p.id === prodId);
    setItems((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (!prod) return { ...row, product_id: "" };
        return {
          ...row,
          product_id: prod.id,
          barcode: prod.barcode || "",
          sku: prod.sku,
          product_name: prod.name,
          unit: prod.unit,
          mrp: Number(prod.mrp),
          selling_price: Number(prod.selling_price),
          gst_percentage: Number(prod.gst_percentage),
        };
      })
    );
  }

  function updateItem(
    index: number,
    field: keyof ManualItemRow,
    value: string | number
  ) {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  }

  async function submitGrn(status: "DRAFT" | "SUBMITTED") {
    setMessage(null);
    if (!supplierId || !invoiceNumber.trim()) {
      setMessage({
        type: "error",
        text: "Please select a supplier and enter the supplier invoice number.",
      });
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.product_name.trim()) {
        setMessage({
          type: "error",
          text: `Row ${i + 1}: Product name is required.`,
        });
        return;
      }
      if (
        Number(it.quantity_received) !==
        Number(it.quantity_accepted) + Number(it.quantity_rejected)
      ) {
        setMessage({
          type: "error",
          text: `Row ${i + 1}: Quantity Received (${it.quantity_received}) must equal Accepted (${it.quantity_accepted}) + Rejected (${it.quantity_rejected}).`,
        });
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/grn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grn_number: grnNumber,
          supplier_id: supplierId,
          supplier_invoice_number: invoiceNumber,
          invoice_date: invoiceDate,
          received_date: receivedDate,
          status,
          remarks,
          items: items.map((it) => ({
            ...it,
            product_id: it.product_id || null,
            quantity_received: Number(it.quantity_received),
            quantity_accepted: Number(it.quantity_accepted),
            quantity_rejected: Number(it.quantity_rejected),
            purchase_rate: Number(it.purchase_rate),
            mrp: Number(it.mrp),
            selling_price: Number(it.selling_price),
            gst_percentage: Number(it.gst_percentage),
            expiry_date: it.expiry_date || null,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Failed to save GRN.",
        });
        return;
      }

      setMessage({
        type: "success",
        text: `GRN ${data.grn.grn_number} saved as ${status}. Note: Stock only updates after Admin approval and posting.`,
      });
      setGrnNumber(
        `GRN-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
      );
      setInvoiceNumber("");
      setRemarks("");
      setItems([emptyItem()]);
      loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickSubmitDraft(id: string) {
    const res = await fetch(`/api/grn/${id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SUBMIT" }),
    });
    if (res.ok) {
      loadData();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#17251D]">
            Goods Receipt Note (GRN)
          </h1>
          <p className="text-sm text-slate-500">
            Record supplier deliveries manually or bulk import via Excel.
          </p>
        </div>
        <Link href="/staff/grn/import">
          <Button variant="outline">
            <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
            <span>Excel GRN Import</span>
          </Button>
        </Link>
      </div>

      {message && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
            message.type === "success"
              ? "border-emerald-200 bg-[#F0FDF4] text-[#166534]"
              : "border-red-200 bg-red-50 text-[#DC2626]"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* GoFrugal Sync Info Banner for Staff 1 */}
      <Card className="border-emerald-200/70 bg-[#F0FDF4]/50">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-[#166534]">
                GoFrugal POS Sync Info
              </span>
              <Badge variant={gfSync.configured && gfSync.enabled ? "success" : "warning"}>
                {gfSync.configured && gfSync.enabled
                  ? "Connected"
                  : "Standby Mode (Supabase MVP)"}
              </Badge>
            </div>
            <p className="text-slate-600">
              Mapped Products:{" "}
              <strong>
                {products.filter((p) => Boolean(p.gofrugal_product_id)).length}
              </strong>{" "}
              / {products.length}
              {gfSync.lastSync && (
                <>
                  {" "}• Last Sync: <strong>{gfSync.lastSync.sync_type}</strong> (
                  {gfSync.lastSync.status}) on{" "}
                  {formatDateTime(gfSync.lastSync.created_at)}
                </>
              )}
            </p>
          </div>
          <span className="text-[11px] text-slate-500">
            GRNs are processed in SPM &amp; posted to Supabase inventory.
          </span>
        </CardContent>
      </Card>

      {/* Manual GRN Entry Form */}
      <Card>
        <CardHeader>
          <CardTitle>New Manual GRN Entry</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                GRN Number *
              </label>
              <Input
                value={grnNumber}
                onChange={(e) => setGrnNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Supplier *
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="">Select supplier...</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Supplier Invoice No. *
              </label>
              <Input
                placeholder="INV-2026-001"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Invoice Date *
              </label>
              <Input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Received Date *
              </label>
              <Input
                type="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Remarks
              </label>
              <Input
                placeholder="Delivery notes..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#17251D]">
                Received Products
              </h4>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setItems((prev) => [...prev, emptyItem()])}
              >
                <Plus className="h-4 w-4" />
                <span>Add Product Row</span>
              </Button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-[#F8FAF9] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#166534]">
                      Item #{idx + 1}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-[#DC2626] hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-medium text-slate-600">
                        Match Existing Product
                      </label>
                      <select
                        value={item.product_id}
                        onChange={(e) =>
                          handleSelectProduct(idx, e.target.value)
                        }
                        className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
                      >
                        <option value="">-- Select or enter manually --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku}){p.gofrugal_product_id ? ` [GF:${p.gofrugal_product_id}]` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Product Name *
                      </label>
                      <Input
                        className="h-9"
                        value={item.product_name}
                        onChange={(e) =>
                          updateItem(idx, "product_name", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Barcode / SKU
                      </label>
                      <Input
                        className="h-9"
                        placeholder="Barcode"
                        value={item.barcode}
                        onChange={(e) =>
                          updateItem(idx, "barcode", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Received
                      </label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9"
                        value={item.quantity_received}
                        onChange={(e) =>
                          updateItem(
                            idx,
                            "quantity_received",
                            Number(e.target.value)
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Accepted
                      </label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9"
                        value={item.quantity_accepted}
                        onChange={(e) =>
                          updateItem(
                            idx,
                            "quantity_accepted",
                            Number(e.target.value)
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Rejected
                      </label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9"
                        value={item.quantity_rejected}
                        onChange={(e) =>
                          updateItem(
                            idx,
                            "quantity_rejected",
                            Number(e.target.value)
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Purchase Rate
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="h-9"
                        value={item.purchase_rate}
                        onChange={(e) =>
                          updateItem(
                            idx,
                            "purchase_rate",
                            Number(e.target.value)
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        MRP
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="h-9"
                        value={item.mrp}
                        onChange={(e) =>
                          updateItem(idx, "mrp", Number(e.target.value))
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Selling Price
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="h-9"
                        value={item.selling_price}
                        onChange={(e) =>
                          updateItem(
                            idx,
                            "selling_price",
                            Number(e.target.value)
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Batch No.
                      </label>
                      <Input
                        className="h-9"
                        value={item.batch_number}
                        onChange={(e) =>
                          updateItem(idx, "batch_number", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-600">
                        Expiry Date
                      </label>
                      <Input
                        type="date"
                        className="h-9"
                        value={item.expiry_date}
                        onChange={(e) =>
                          updateItem(idx, "expiry_date", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => submitGrn("DRAFT")}
            >
              <Save className="h-4 w-4" />
              <span>Save as Draft</span>
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={() => submitGrn("SUBMITTED")}
            >
              <Send className="h-4 w-4" />
              <span>Submit GRN to Admin</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent GRNs */}
      <Card>
        <CardHeader>
          <CardTitle>Recent GRN Records</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading GRNs...</p>
          ) : grns.length === 0 ? (
            <p className="text-sm text-slate-500">No GRNs recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">GRN No.</th>
                    <th className="py-2.5 pr-4">Supplier</th>
                    <th className="py-2.5 pr-4">Invoice</th>
                    <th className="py-2.5 pr-4">Received</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {grns.map((g) => (
                    <tr key={g.id}>
                      <td className="py-3 pr-4 font-medium">{g.grn_number}</td>
                      <td className="py-3 pr-4">
                        {g.supplier?.name || "—"}
                      </td>
                      <td className="py-3 pr-4">{g.supplier_invoice_number}</td>
                      <td className="py-3 pr-4">
                        {formatDate(g.received_date)}
                      </td>
                      <td className="py-3 pr-4">{formatINR(g.total_amount)}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            g.status === "POSTED" || g.status === "APPROVED"
                              ? "success"
                              : g.status === "REJECTED"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {g.status}
                        </Badge>
                      </td>
                      <td className="py-3">
                        {(g.status === "DRAFT" || g.status === "RETURNED") && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleQuickSubmitDraft(g.id)}
                          >
                            Submit to Admin
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
