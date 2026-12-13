"use client";

import React, { useEffect, useState } from "react";
import { Upload, CheckCircle2, AlertCircle, Trash2, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/types/database";

export default function StaffProductImageUploadPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isPrimary, setIsPrimary] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [fetchingWeb, setFetchingWeb] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function loadProducts() {
    const res = await fetch("/api/products");
    const data = await res.json();
    const list: Product[] = data.products || [];
    setProducts(list);
    if (list.length > 0 && !selectedProductId) {
      setSelectedProductId(list[0].id);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadProducts());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProductId || !file) return;
    setMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("isPrimary", String(isPrimary));

      const res = await fetch(`/api/products/${selectedProductId}/images`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "error", text: data.error || "Upload failed." });
        return;
      }
      setMsg({
        type: "success",
        text: "Image uploaded to Supabase Storage! Pending Admin approval before appearing on the customer storefront.",
      });
      setFile(null);
      loadProducts();
    } finally {
      setUploading(false);
    }
  }

  async function handleFetchFromWeb() {
    if (!selectedProductId) return;
    setMsg(null);
    setFetchingWeb(true);
    try {
      const res = await fetch(`/api/products/${selectedProductId}/images/fetch`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "error", text: data.error || "Web image fetch failed." });
        return;
      }
      setMsg({
        type: "success",
        text: "Fetched product image from web and saved to Supabase Storage!",
      });
      loadProducts();
    } finally {
      setFetchingWeb(false);
    }
  }

  async function handleDelete(imageId: string) {
    const res = await fetch(`/api/products/images/${imageId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      loadProducts();
    }
  }

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Product Image Upload
        </h1>
        <p className="text-sm text-slate-500">
          Upload main and gallery photographs to Supabase Storage. Admin
          approval is required for customer visibility.
        </p>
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

      <Card>
        <CardHeader>
          <CardTitle>Upload Photograph</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Select Product
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Image File (JPG, PNG, WEBP • Max 5MB)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="rounded border-slate-300 text-[#16A34A]"
                />
                <span>Set as Primary Product Image</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!selectedProductId || fetchingWeb}
                  onClick={handleFetchFromWeb}
                >
                  <Globe className="h-4 w-4 text-[#16A34A]" />
                  <span>
                    {fetchingWeb ? "Fetching..." : "Auto-Fetch from Web"}
                  </span>
                </Button>
                <Button type="submit" disabled={!file || uploading}>
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? "Uploading..." : "Upload to Storage"}</span>
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {selectedProduct && (
        <Card>
          <CardHeader>
            <CardTitle>Images for {selectedProduct.name}</CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedProduct.product_images?.length ? (
              <p className="text-sm text-slate-500">
                No images uploaded for this product yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {selectedProduct.product_images.map((img) => (
                  <div
                    key={img.id}
                    className="rounded-xl border border-slate-200 overflow-hidden bg-white"
                  >
                    <div className="aspect-square bg-slate-100 relative">
                      {img.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={img.image_url}
                          alt={selectedProduct.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                      {img.is_primary && (
                        <span className="absolute top-2 left-2 rounded-md bg-[#166534] px-2 py-0.5 text-[10px] font-semibold text-white">
                          PRIMARY
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-2">
                      <Badge
                        variant={
                          img.approval_status === "APPROVED"
                            ? "success"
                            : img.approval_status === "REJECTED" ||
                                img.approval_status === "REPLACEMENT_REQUESTED"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {img.approval_status}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => handleDelete(img.id)}
                        className="p-1 text-slate-400 hover:text-[#DC2626]"
                        title="Delete image"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
