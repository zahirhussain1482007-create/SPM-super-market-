"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, Save, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { StoreSettings } from "@/types/database";

interface IntegrationLog {
  id: string;
  sync_type: string;
  status: string;
  records_processed: number;
  records_failed: number;
  error_message: string | null;
  created_at: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [gfStatus, setGfStatus] = useState<{
    enabled: boolean;
    configured: boolean;
    logs: IntegrationLog[];
  }>({ enabled: false, configured: false, logs: [] });
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function loadAll() {
    const [setRes, gfRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/integrations/gofrugal/sync"),
    ]);
    const [setData, gfData] = await Promise.all([setRes.json(), gfRes.json()]);
    setSettings(setData.settings || null);
    setGfStatus({
      enabled: Boolean(gfData.enabled),
      configured: Boolean(gfData.configured),
      logs: gfData.logs || [],
    });
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadAll());
  }, []);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_name: settings.store_name,
          business_address: settings.business_address,
          contact_number: settings.contact_number,
          gstin: settings.gstin,
          opening_hours: settings.opening_hours,
          closing_hours: settings.closing_hours,
          min_order_amount: Number(settings.min_order_amount),
          delivery_fee: Number(settings.delivery_fee),
          free_delivery_threshold: Number(settings.free_delivery_threshold),
          default_low_stock_threshold: Number(
            settings.default_low_stock_threshold
          ),
        }),
      });
      if (res.ok) {
        setMsg({ type: "success", text: "Store settings saved." });
      } else {
        setMsg({ type: "error", text: "Failed to save settings." });
      }
    } finally {
      setSaving(false);
    }
  }

  async function triggerGoFrugalSync(
    syncType: "PRODUCTS" | "STOCK" | "ORDERS"
  ) {
    setSyncing(true);
    setMsg(null);
    try {
      const res = await fetch("/api/integrations/gofrugal/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncType }),
      });
      const data = await res.json();
      setMsg({
        type: data.ok ? "success" : "error",
        text: data.message || "Sync completed.",
      });
      loadAll();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Store Settings &amp; GoFrugal Integration
        </h1>
        <p className="text-sm text-slate-500">
          Configure store details, delivery fees, GSTIN, and monitor GoFrugal
          POS synchronization.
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

      {settings && (
        <Card>
          <CardHeader>
            <CardTitle>Business &amp; Delivery Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveSettings} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Store Name
                  </label>
                  <Input
                    value={settings.store_name}
                    onChange={(e) =>
                      setSettings({ ...settings, store_name: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    GSTIN
                  </label>
                  <Input
                    value={settings.gstin}
                    onChange={(e) =>
                      setSettings({ ...settings, gstin: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Business Address
                  </label>
                  <Input
                    value={settings.business_address}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        business_address: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Contact Number
                  </label>
                  <Input
                    value={settings.contact_number}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        contact_number: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Minimum Order Amount (₹)
                  </label>
                  <Input
                    type="number"
                    value={settings.min_order_amount}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        min_order_amount: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Delivery Fee (₹)
                  </label>
                  <Input
                    type="number"
                    value={settings.delivery_fee}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        delivery_fee: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Free Delivery Threshold (₹)
                  </label>
                  <Input
                    type="number"
                    value={settings.free_delivery_threshold}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        free_delivery_threshold: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Default Low Stock Threshold
                  </label>
                  <Input
                    type="number"
                    value={settings.default_low_stock_threshold}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        default_low_stock_threshold: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  <span>{saving ? "Saving..." : "Save Settings"}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* GoFrugal Integration Dashboard */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>GoFrugal POS Integration</CardTitle>
              <p className="text-xs text-slate-500">
                Server-side connector. MVP operates in standalone Supabase mode
                when credentials are not configured.
              </p>
            </div>
            <Badge variant={gfStatus.configured ? "success" : "warning"}>
              {gfStatus.configured
                ? "Credentials Configured"
                : "Standby Mode (No Credentials)"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={syncing}
              onClick={() => triggerGoFrugalSync("PRODUCTS")}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Sync Products</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={syncing}
              onClick={() => triggerGoFrugalSync("STOCK")}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Sync Stock</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={syncing}
              onClick={() => triggerGoFrugalSync("ORDERS")}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Sync Sales Orders</span>
            </Button>
          </div>

          {gfStatus.logs.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Sync Type</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Processed / Failed</th>
                    <th className="py-2 pr-4">Message</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {gfStatus.logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-4 font-medium">{l.sync_type}</td>
                      <td className="py-2 pr-4">
                        <Badge
                          variant={
                            l.status === "SUCCESS" ? "success" : "warning"
                          }
                        >
                          {l.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4">
                        {l.records_processed} / {l.records_failed}
                      </td>
                      <td className="py-2 pr-4 text-slate-500">
                        {l.error_message || "—"}
                      </td>
                      <td className="py-2 text-slate-400">
                        {formatDateTime(l.created_at)}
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
