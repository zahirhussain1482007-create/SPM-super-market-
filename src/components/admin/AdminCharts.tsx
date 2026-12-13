"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminChartsProps {
  dailySales: { label: string; online: number; physical: number }[];
  weeklySales: { label: string; online: number; physical: number }[];
  monthlySales: { label: string; online: number; physical: number }[];
  topProducts: { name: string; units: number }[];
  statusDistribution: { name: string; value: number }[];
}

const PIE_COLORS = [
  "#166534",
  "#16A34A",
  "#22C55E",
  "#D97706",
  "#0284C7",
  "#DC2626",
];

export function AdminCharts({
  dailySales,
  weeklySales,
  monthlySales,
  topProducts,
  statusDistribution,
}: AdminChartsProps) {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("daily");

  const activeSales =
    period === "daily"
      ? dailySales
      : period === "weekly"
        ? weeklySales
        : monthlySales;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Online vs Physical Store Sales (₹)</CardTitle>
            <p className="text-xs text-slate-500">
              Physical store sales sync when GoFrugal POS connector is active
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAF9] p-1 text-xs">
            {(["daily", "weekly", "monthly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-lg font-medium capitalize transition-colors ${
                  period === p
                    ? "bg-white text-[#166534] shadow-xs"
                    : "text-slate-500 hover:text-[#17251D]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeSales}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="online"
                name="Online Sales (₹)"
                stroke="#16A34A"
                fill="#16A34A"
                fillOpacity={0.18}
              />
              <Area
                type="monotone"
                dataKey="physical"
                name="Physical POS (₹)"
                stroke="#166534"
                fill="#166534"
                fillOpacity={0.12}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Selling Products</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {topProducts.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              No completed order items yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={120}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="units" name="Units Sold" fill="#16A34A" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Order Status Distribution</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {statusDistribution.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              No orders placed yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {statusDistribution.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
