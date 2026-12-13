"use client";

import React, { useEffect, useState } from "react";
import {
  Download,
  Upload,
  AlertCircle,
  CheckCircle2,
  Save,
  Send,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { ParsedGrnHeader, ParsedGrnItemRow } from "@/lib/services/grn-excel";

interface PreviewResponse {
  fileHash: string;
  fileName: string;
  header: ParsedGrnHeader | null;
  matchedSupplierId: string | null;
  headerErrors: string[];
  items: ParsedGrnItemRow[];
  totalRows: number;
  validRows: number;
  invalidRows: number;
  unmappedCount: number;
  canCommit: boolean;
}

interface ImportLog {
  id: string;
  file_name: string;
  total_rows: number;
  successful_rows: number;
  failed_rows: number;
  grn_number: string | null;
  import_status: string;
  created_at: string;
}

export default function StaffGrnImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [logs, setLogs] = useState<ImportLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function loadLogs() {
    const res = await fetch("/api/grn/import/logs");
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs || []);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadLogs());
  }, []);

  async function handlePreview(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setFeedback(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "preview");

      const res = await fetch("/api/grn/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Preview failed." });
        return;
      }
      setPreview(data);
    } finally {
      setLoading(false);
    }
  }

  async function handleCommit(status: "DRAFT" | "SUBMITTED") {
    if (!file) return;
    setFeedback(null);
    setCommitting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "commit");
      fd.append("status", status);

      const res = await fetch("/api/grn/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Import failed.",
        });
        loadLogs();
        return;
      }

      setFeedback({
        type: "success",
        text: `GRN ${data.grn.grn_number} imported and saved as ${status}. Original Excel stored in private Supabase Storage.`,
      });
      setPreview(null);
      setFile(null);
      loadLogs();
    } finally {
      setCommitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#17251D]">
            Excel GRN Import
          </h1>
          <p className="text-sm text-slate-500">
            Download the official template, fill in GRN_Header &amp; GRN_Items,
            and upload for validation.
          </p>
        </div>
        <a href="/api/grn/template" download="SPM_GRN_Template.xlsx">
          <Button variant="secondary">
            <Download className="h-4 w-4" />
            <span>Download GRN Excel Template</span>
          </Button>
        </a>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-[#F0FDF4] text-[#166534]"
              : "border-red-200 bg-red-50 text-[#DC2626]"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Upload Box */}
      <Card>
        <CardHeader>
          <CardTitle>Upload Filled GRN Excel (.xlsx)</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handlePreview}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
          >
            <label className="flex-1 flex items-center gap-3 rounded-xl border-2 border-dashed border-slate-200 bg-[#F8FAF9] px-4 py-3 cursor-pointer hover:border-[#16A34A]">
              <FileSpreadsheet className="h-5 w-5 text-[#16A34A]" />
              <span className="text-sm text-slate-700 truncate">
                {file ? file.name : "Choose .xlsx file to validate..."}
              </span>
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setPreview(null);
                }}
              />
            </label>
            <Button type="submit" disabled={!file || loading}>
              <Upload className="h-4 w-4" />
              <span>{loading ? "Validating..." : "Validate & Preview"}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Validation Preview */}
      {preview && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Import Preview — {preview.fileName}</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="neutral">Total: {preview.totalRows}</Badge>
                <Badge variant="success">Valid: {preview.validRows}</Badge>
                <Badge
                  variant={preview.invalidRows > 0 ? "danger" : "neutral"}
                >
                  Invalid: {preview.invalidRows}
                </Badge>
                {preview.unmappedCount > 0 && (
                  <Badge variant="warning">
                    Unmapped Products: {preview.unmappedCount}
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {preview.headerErrors.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-1">
                <p className="text-sm font-semibold text-[#DC2626]">
                  Header / Duplicate Validation Errors
                </p>
                <ul className="list-disc pl-5 text-xs text-[#DC2626] space-y-0.5">
                  {preview.headerErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {preview.header && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 rounded-xl bg-[#F8FAF9] p-4 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">GRN Number</span>
                  <span className="font-semibold">
                    {preview.header.grn_number || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Supplier</span>
                  <span className="font-semibold">
                    {preview.header.supplier_name || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Invoice No.</span>
                  <span className="font-semibold">
                    {preview.header.supplier_invoice_number || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Invoice Date</span>
                  <span className="font-semibold">
                    {preview.header.invoice_date || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Received Date</span>
                  <span className="font-semibold">
                    {preview.header.received_date || "—"}
                  </span>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Row</th>
                    <th className="py-2 pr-3">Product / Match</th>
                    <th className="py-2 pr-3">Barcode / SKU</th>
                    <th className="py-2 pr-3">Rec / Acc / Rej</th>
                    <th className="py-2 pr-3">Rate / MRP / SP</th>
                    <th className="py-2">Validation Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.items.map((row) => (
                    <tr
                      key={row.rowNumber}
                      className={row.isValid ? "" : "bg-red-50/60"}
                    >
                      <td className="py-2.5 pr-3 font-mono">{row.rowNumber}</td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-[#17251D]">
                          {row.product_name || "—"}
                        </p>
                        {row.matchedProductId ? (
                          <span className="text-[11px] text-[#16A34A]">
                            Matched: {row.matchedProductName}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#D97706]">
                            Product not found in catalogue
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">
                        {row.barcode || "—"} / {row.sku || "—"}
                      </td>
                      <td className="py-2.5 pr-3">
                        {row.quantity_received} / {row.quantity_accepted} /{" "}
                        {row.quantity_rejected}
                      </td>
                      <td className="py-2.5 pr-3">
                        ₹{row.purchase_rate} / ₹{row.mrp} / ₹{row.selling_price}
                      </td>
                      <td className="py-2.5">
                        {row.isValid ? (
                          <Badge variant="success">Valid</Badge>
                        ) : (
                          <div className="space-y-0.5 text-[#DC2626]">
                            {row.errors.map((err, i) => (
                              <p key={i}>• {err}</p>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                variant="outline"
                disabled={!preview.canCommit || committing}
                onClick={() => handleCommit("DRAFT")}
              >
                <Save className="h-4 w-4" />
                <span>Save Valid GRN as Draft</span>
              </Button>
              <Button
                disabled={!preview.canCommit || committing}
                onClick={() => handleCommit("SUBMITTED")}
              >
                <Send className="h-4 w-4" />
                <span>Submit GRN to Admin</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import History */}
      <Card>
        <CardHeader>
          <CardTitle>Excel Import History</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">
              No Excel imports recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">File Name</th>
                    <th className="py-2 pr-4">GRN Ref</th>
                    <th className="py-2 pr-4">Rows (OK / Fail)</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 font-medium">
                        {log.file_name}
                      </td>
                      <td className="py-2.5 pr-4 font-mono">
                        {log.grn_number || "—"}
                      </td>
                      <td className="py-2.5 pr-4">
                        {log.total_rows} ({log.successful_rows} /{" "}
                        {log.failed_rows})
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge
                          variant={
                            log.import_status === "SUCCESS"
                              ? "success"
                              : "danger"
                          }
                        >
                          {log.import_status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-slate-500">
                        {formatDateTime(log.created_at)}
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
