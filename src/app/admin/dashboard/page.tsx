import React from "react";
import Link from "next/link";
import {
  IndianRupee,
  ShoppingBag,
  Package,
  AlertTriangle,
  ClipboardList,
  Users,
} from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { formatINR } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const supabase = await createServerSupabaseClient();

  const [
    { data: orders },
    { data: products },
    { data: pendingGrns },
    { count: customerCount },
    { data: orderItems },
  ] = await Promise.all([
    supabase.from("orders").select("id, status, total_amount, created_at"),
    supabase
      .from("products")
      .select("id, name, low_stock_threshold, inventory(available_quantity)"),
    supabase
      .from("grns")
      .select("id, status")
      .in("status", ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "READY_FOR_POSTING"]),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("order_items").select("product_name, quantity_ordered"),
  ]);

  const orderList = orders || [];
  const onlineSales = orderList
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const physicalSales = 0; // Populated when GoFrugal POS sync is enabled
  const totalSales = onlineSales + physicalSales;

  const totalOrders = orderList.length;
  const pendingOrders = orderList.filter(
    (o) => !["DELIVERED", "CANCELLED"].includes(o.status)
  ).length;
  const completedOrders = orderList.filter(
    (o) => o.status === "DELIVERED"
  ).length;

  const productList = products || [];
  const lowStockCount = productList.filter((p) => {
    const inv = Array.isArray(p.inventory) ? p.inventory[0] : p.inventory;
    const avail = inv?.available_quantity ?? 0;
    return avail <= p.low_stock_threshold;
  }).length;

  // Aggregate status distribution
  const statusMap = new Map<string, number>();
  for (const o of orderList) {
    statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
  }
  const statusDistribution = Array.from(statusMap.entries()).map(
    ([name, value]) => ({ name, value })
  );

  // Aggregate top products
  const prodSalesMap = new Map<string, number>();
  for (const item of orderItems || []) {
    prodSalesMap.set(
      item.product_name,
      (prodSalesMap.get(item.product_name) || 0) + item.quantity_ordered
    );
  }
  const topProducts = Array.from(prodSalesMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, units]) => ({ name, units }));

  // Build daily sales series (last 7 days)
  const dayBuckets = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayBuckets.set(key, 0);
  }
  for (const o of orderList) {
    if (o.status === "CANCELLED") continue;
    const key = o.created_at.slice(0, 10);
    if (dayBuckets.has(key)) {
      dayBuckets.set(key, (dayBuckets.get(key) || 0) + Number(o.total_amount));
    }
  }
  const dailySales = Array.from(dayBuckets.entries()).map(([label, online]) => ({
    label: label.slice(5),
    online,
    physical: 0,
  }));

  const weeklySales = [
    { label: "W-3", online: 0, physical: 0 },
    { label: "W-2", online: 0, physical: 0 },
    { label: "W-1", online: 0, physical: 0 },
    { label: "Current", online: onlineSales, physical: 0 },
  ];
  const monthlySales = [
    { label: "Prev Month", online: 0, physical: 0 },
    { label: "Current Month", online: onlineSales, physical: 0 },
  ];

  const kpis = [
    {
      label: "Total Sales",
      value: formatINR(totalSales),
      sub: `Online: ${formatINR(onlineSales)} • POS: ${formatINR(physicalSales)}`,
      icon: <IndianRupee className="h-5 w-5 text-[#16A34A]" />,
    },
    {
      label: "Orders",
      value: String(totalOrders),
      sub: `${pendingOrders} Pending • ${completedOrders} Completed`,
      icon: <ShoppingBag className="h-5 w-5 text-[#16A34A]" />,
    },
    {
      label: "Products & Low Stock",
      value: `${productList.length} / ${lowStockCount}`,
      sub: `${lowStockCount} items at or below threshold`,
      icon:
        lowStockCount > 0 ? (
          <AlertTriangle className="h-5 w-5 text-[#D97706]" />
        ) : (
          <Package className="h-5 w-5 text-[#16A34A]" />
        ),
    },
    {
      label: "Pending GRNs",
      value: String(pendingGrns?.length || 0),
      sub: "Awaiting review, approval, or posting",
      icon: <ClipboardList className="h-5 w-5 text-[#16A34A]" />,
    },
    {
      label: "Total Customers",
      value: String(customerCount || 0),
      sub: "Registered online shoppers",
      icon: <Users className="h-5 w-5 text-[#16A34A]" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#17251D]">
            Admin Executive Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Monitor store sales, GRN approvals, inventory health, and online
            orders.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/grn"
            className="rounded-xl bg-[#F0FDF4] border border-[#16A34A]/20 px-3.5 py-2 text-xs font-semibold text-[#166534] hover:bg-emerald-100"
          >
            Review Pending GRNs ({pendingGrns?.length || 0})
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {kpi.label}
                </span>
                <div className="h-8 w-8 rounded-lg bg-[#F0FDF4] flex items-center justify-center">
                  {kpi.icon}
                </div>
              </div>
              <p className="text-2xl font-bold text-[#17251D]">{kpi.value}</p>
              <p className="text-[11px] text-slate-500">{kpi.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminCharts
        dailySales={dailySales}
        weeklySales={weeklySales}
        monthlySales={monthlySales}
        topProducts={topProducts}
        statusDistribution={statusDistribution}
      />
    </div>
  );
}
