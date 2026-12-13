"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatINR } from "@/lib/utils";
import type { Product, ProductImage } from "@/types/database";

interface ImageWithProduct extends ProductImage {
  productName: string;
  sku: string;
}

export default function AdminProductsAndImagesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  async function loadProducts() {
    setLoading(true);
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(data.products || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadProducts());
  }, []);

  async function reviewImage(
    imageId: string,
    status: "APPROVED" | "REJECTED" | "REPLACEMENT_REQUESTED"
  ) {
    setProcessingId(imageId);
    try {
      const res = await fetch(`/api/products/images/${imageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approval_status: status,
          rejection_reason:
            status === "APPROVED" ? null : `Marked ${status} by Admin`,
        }),
      });
      if (res.ok) {
        loadProducts();
      }
    } finally {
      setProcessingId(null);
    }
  }

  const allImages: ImageWithProduct[] = products.flatMap((p) =>
    (p.product_images || []).map((img) => ({
      ...img,
      productName: p.name,
      sku: p.sku,
    }))
  );

  const pendingImages = allImages.filter((i) => i.approval_status === "PENDING");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Catalogue &amp; Product Image Approval
        </h1>
        <p className="text-sm text-slate-500">
          Review uploaded product photographs. Only approved images appear on
          the customer storefront.
        </p>
      </div>

      {/* Pending Image Approvals */}
      <Card>
        <CardHeader>
          <CardTitle>
            Pending Image Approvals ({pendingImages.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading images...</p>
          ) : pendingImages.length === 0 ? (
            <p className="text-sm text-slate-500">
              No pending product images to review.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingImages.map((img) => (
                <div
                  key={img.id}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-white"
                >
                  <div className="aspect-video bg-slate-100">
                    {img.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img.image_url}
                        alt={img.productName}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-4 space-y-3">
                    <div>
                      <p className="font-semibold text-sm text-[#17251D]">
                        {img.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        SKU: {img.sku} • {formatDateTime(img.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={processingId === img.id}
                        onClick={() => reviewImage(img.id, "APPROVED")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="warning"
                        disabled={processingId === img.id}
                        onClick={() =>
                          reviewImage(img.id, "REPLACEMENT_REQUESTED")
                        }
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Replace</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={processingId === img.id}
                        onClick={() => reviewImage(img.id, "REJECTED")}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Full Catalogue */}
      <Card>
        <CardHeader>
          <CardTitle>Product Catalogue ({products.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">SKU</th>
                  <th className="py-2 pr-4">MRP / Selling</th>
                  <th className="py-2 pr-4">Available</th>
                  <th className="py-2">Visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{p.sku}</td>
                    <td className="py-2.5 pr-4">
                      {formatINR(p.mrp)} /{" "}
                      <span className="font-semibold text-[#166534]">
                        {formatINR(p.selling_price)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">
                      {p.inventory?.available_quantity ?? 0}
                    </td>
                    <td className="py-2.5">
                      <Badge
                        variant={p.is_ecommerce_visible ? "success" : "neutral"}
                      >
                        {p.is_ecommerce_visible ? "Online Active" : "Hidden"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
