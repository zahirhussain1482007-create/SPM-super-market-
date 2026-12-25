"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, ImagePlus, Search, CheckCircle2, AlertCircle, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import type { Category, Product } from "@/types/database";

export default function StaffProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [form, setForm] = useState({
    sku: "",
    barcode: "",
    name: "",
    category_id: "",
    brand: "",
    unit: "1 pc",
    package_size: "",
    mrp: 0,
    selling_price: 0,
    gst_percentage: 0,
    description: "",
    is_ecommerce_visible: true,
  });

  async function loadAll(q = "") {
    const [prodRes, catRes] = await Promise.all([
      fetch(`/api/products${q ? `?q=${encodeURIComponent(q)}` : ""}`),
      fetch("/api/categories"),
    ]);
    const [prodData, catData] = await Promise.all([
      prodRes.json(),
      catRes.json(),
    ]);
    setProducts(prodData.products || []);
    setCategories(catData.categories || []);
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadAll());
  }, []);

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          category_id: form.category_id || null,
          mrp: Number(form.mrp),
          selling_price: Number(form.selling_price),
          gst_percentage: Number(form.gst_percentage),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "error", text: data.error || "Failed to create product" });
        return;
      }
      setMsg({ type: "success", text: `Created product "${data.product.name}".` });
      setShowForm(false);
      setForm({
        sku: "",
        barcode: "",
        name: "",
        category_id: "",
        brand: "",
        unit: "1 pc",
        package_size: "",
        mrp: 0,
        selling_price: 0,
        gst_percentage: 0,
        description: "",
        is_ecommerce_visible: true,
      });
      loadAll(search);
    } finally {
      setSaving(false);
    }
  }

  async function handleBulkExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg(null);
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/products/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "error", text: data.error || "Excel import failed" });
        return;
      }
      setMsg({
        type: "success",
        text: data.message || `Imported ${data.productsUpserted} products.`,
      });
      await loadAll(search);
    } catch {
      setMsg({ type: "error", text: "Failed to upload Excel file." });
    } finally {
      setImporting(false);
      if (excelInputRef.current) excelInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#17251D]">
            Product Catalogue
          </h1>
          <p className="text-sm text-slate-500">
            Create and maintain products, barcodes, SKUs, and pricing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={excelInputRef}
            type="file"
            accept=".xls,.xlsx"
            onChange={handleBulkExcelUpload}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            disabled={importing}
            onClick={() => excelInputRef.current?.click()}
          >
            <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
            <span>{importing ? "Importing Excel..." : "Import Excel Products"}</span>
          </Button>
          <Link href="/staff/products/upload">
            <Button variant="outline">
              <ImagePlus className="h-4 w-4 text-[#16A34A]" />
              <span>Upload Images</span>
            </Button>
          </Link>
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            <span>{showForm ? "Cancel" : "Add Product"}</span>
          </Button>
        </div>
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
            msg.type === "success"
              ? "border-emerald-200 bg-[#F0FDF4] text-[#166534]"
              : "border-red-200 bg-red-50 text-[#DC2626]"
          }`}
        >
          {msg.type === "success" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create New Product</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Product Name *
                  </label>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    SKU *
                  </label>
                  <Input
                    required
                    placeholder="SPM-GR-010"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Barcode
                  </label>
                  <Input
                    placeholder="8901000..."
                    value={form.barcode}
                    onChange={(e) =>
                      setForm({ ...form, barcode: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Category
                  </label>
                  <select
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                    className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Select category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Brand
                  </label>
                  <Input
                    value={form.brand}
                    onChange={(e) =>
                      setForm({ ...form, brand: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Unit / Package Size *
                  </label>
                  <Input
                    required
                    placeholder="500 g"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    MRP (₹) *
                  </label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.mrp}
                    onChange={(e) =>
                      setForm({ ...form, mrp: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Selling Price (₹) *
                  </label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.selling_price}
                    onChange={(e) =>
                      setForm({ ...form, selling_price: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    GST %
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.gst_percentage}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gst_percentage: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Description
                </label>
                <Input
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Create Product"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle>All Products ({products.length})</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <Input
                placeholder="Search name, SKU, barcode..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  loadAll(e.target.value);
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4">SKU / Barcode / GF</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">MRP / Selling</th>
                  <th className="py-2.5 pr-4">Available Stock</th>
                  <th className="py-2.5">Images</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const approvedCount =
                    p.product_images?.filter(
                      (i) => i.approval_status === "APPROVED"
                    ).length || 0;
                  const pendingCount =
                    p.product_images?.filter(
                      (i) => i.approval_status === "PENDING"
                    ).length || 0;
                  return (
                    <tr key={p.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[#17251D]">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.brand ? `${p.brand} • ` : ""}
                          {p.unit}
                        </p>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {p.sku}
                        <br />
                        <span className="text-slate-400">
                          {p.barcode || "No barcode"}
                        </span>
                        {p.gofrugal_product_id && (
                          <span className="block text-[10px] text-[#166534]">
                            GF: {p.gofrugal_product_id}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4">{p.category?.name || "—"}</td>
                      <td className="py-3 pr-4">
                        <span className="line-through text-slate-400 text-xs mr-1.5">
                          {formatINR(p.mrp)}
                        </span>
                        <span className="font-semibold text-[#166534]">
                          {formatINR(p.selling_price)}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            (p.inventory?.available_quantity || 0) <=
                            p.low_stock_threshold
                              ? "warning"
                              : "success"
                          }
                        >
                          {p.inventory?.available_quantity ?? 0} units
                        </Badge>
                      </td>
                      <td className="py-3">
                        <div className="flex gap-1.5">
                          <Badge variant="success">
                            {approvedCount} Approved
                          </Badge>
                          {pendingCount > 0 && (
                            <Badge variant="warning">
                              {pendingCount} Pending
                            </Badge>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
