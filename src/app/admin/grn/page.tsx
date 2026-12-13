"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Download,
  PackageCheck,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatINR } from "@/lib/utils";
import type { Grn } from "@/types/database";

export default function AdminGrnApprovalPage() {
  const [grns, setGrns] = useState<Grn[]>([]);
  const [selected, setSelected] = useState<Grn | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function loadGrns() {
    setLoading(true);
    try {
      const res = await fetch("/api/grn");
      const data = await res.json();
      const list: Grn[] = data.grns || [];
      setGrns(list);
      if (selected) {
        const updated = list.find((g) => g.id === selected.id) || null;
        setSelected(updated);
      } else if (list.length > 0) {
        setSelected(list[0]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadGrns());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAction(
    grnId: string,
    action:
      | "UNDER_REVIEW"
      | "APPROVE"
      | "REJECT"
      | "RETURN"
      | "READY_FOR_POSTING"
      | "POST"
  ) {
    if ((action === "REJECT" || action === "RETURN") && !reason.trim()) {
      setMsg({
        type: "error",
        text: "Please enter a reason before rejecting or returning a GRN.",
      });
      return;
    }

    setMsg(null);
    setProcessing(true);
    try {
      const res = await fetch(`/api/grn/${grnId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: reason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "error", text: data.error || "Action failed." });
        return;
      }
      setMsg({
        type: "success",
        text:
          action === "POST"
            ? "GRN posted! Inventory quantities and stock movements updated atomically."
            : `GRN status updated (${action}).`,
      });
      setReason("");
      loadGrns();
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          GRN Approval &amp; Stock Posting
        </h1>
        <p className="text-sm text-slate-500">
          Review submitted GRNs, download original Excel files, approve or
          reject, and post stock to inventory.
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* GRN List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>GRN Queue ({grns.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
            {loading ? (
              <p className="text-sm text-slate-500">Loading GRNs...</p>
            ) : grns.length === 0 ? (
              <p className="text-sm text-slate-500">No GRNs found.</p>
            ) : (
              grns.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelected(g)}
                  className={`w-full text-left rounded-xl border p-3 transition-colors ${
                    selected?.id === g.id
                      ? "border-[#16A34A] bg-[#F0FDF4]"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#17251D]">
                      {g.grn_number}
                    </span>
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
                  </div>
                  <p className="text-xs text-slate-600 mt-1 truncate">
                    {g.supplier?.name || "Unknown Supplier"}
                  </p>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>Inv: {g.supplier_invoice_number}</span>
                    <span>{formatINR(g.total_amount)}</span>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* GRN Details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>
                {selected ? `GRN ${selected.grn_number}` : "Select a GRN"}
              </CardTitle>
              {selected?.excel_file_path && (
                <a
                  href={`/api/grn/${selected.id}/download`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4" />
                    <span>Download Original Excel</span>
                  </Button>
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!selected ? (
              <p className="text-sm text-slate-500">
                Select a GRN from the queue to inspect items and take action.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-[#F8FAF9] p-4 border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 block">Supplier</span>
                    <span className="font-semibold">
                      {selected.supplier?.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Invoice No.</span>
                    <span className="font-semibold">
                      {selected.supplier_invoice_number}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      Invoice / Rec Date
                    </span>
                    <span className="font-semibold">
                      {formatDate(selected.invoice_date)} /{" "}
                      {formatDate(selected.received_date)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Total Value</span>
                    <span className="font-semibold text-[#166534]">
                      {formatINR(selected.total_amount)}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 uppercase text-slate-500">
                      <tr>
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 pr-3">Rec / Acc / Rej</th>
                        <th className="py-2 pr-3">Rate / MRP / SP</th>
                        <th className="py-2 pr-3">GST %</th>
                        <th className="py-2">Batch / Expiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selected.grn_items || []).map((item) => (
                        <tr key={item.id}>
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-[#17251D]">
                              {item.product_name}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {item.barcode || item.sku || "No code"}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3">
                            {item.quantity_received} / {item.quantity_accepted}{" "}
                            / {item.quantity_rejected}
                          </td>
                          <td className="py-2.5 pr-3">
                            ₹{item.purchase_rate} / ₹{item.mrp} / ₹
                            {item.selling_price}
                          </td>
                          <td className="py-2.5 pr-3">{item.gst_percentage}%</td>
                          <td className="py-2.5">
                            {item.batch_number || "—"}
                            {item.expiry_date
                              ? ` • ${formatDate(item.expiry_date)}`
                              : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {selected.status !== "POSTED" && (
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <input
                      type="text"
                      placeholder="Approval note or rejection/return reason..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                      {["SUBMITTED", "UNDER_REVIEW"].includes(
                        selected.status
                      ) && (
                        <>
                          <Button
                            size="sm"
                            disabled={processing}
                            onClick={() => handleAction(selected.id, "APPROVE")}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Approve GRN</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="warning"
                            disabled={processing}
                            onClick={() => handleAction(selected.id, "RETURN")}
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span>Return for Corrections</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={processing}
                            onClick={() => handleAction(selected.id, "REJECT")}
                          >
                            <XCircle className="h-4 w-4" />
                            <span>Reject GRN</span>
                          </Button>
                        </>
                      )}

                      {["APPROVED", "READY_FOR_POSTING"].includes(
                        selected.status
                      ) && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={processing}
                          onClick={() => handleAction(selected.id, "POST")}
                        >
                          <PackageCheck className="h-4 w-4" />
                          <span>Post Stock to Inventory</span>
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
