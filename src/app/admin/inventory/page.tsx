import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function AdminInventoryPage() {
  const supabase = await createServerSupabaseClient();

  const [{ data: inventoryRows }, { data: movements }] = await Promise.all([
    supabase
      .from("inventory")
      .select(
        `
        *,
        product:products(id, name, sku, barcode, unit, low_stock_threshold, safety_stock)
      `
      )
      .order("available_quantity", { ascending: true }),
    supabase
      .from("stock_movements")
      .select(
        `
        *,
        product:products(name, sku)
      `
      )
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Inventory Overview &amp; Stock Movements
        </h1>
        <p className="text-sm text-slate-500">
          Real-time Supabase stock levels, reserved quantities, safety stock,
          and immutable movement ledger.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Stock Levels</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2 pr-4">Available</th>
                  <th className="py-2 pr-4">Reserved</th>
                  <th className="py-2 pr-4">Damaged / Rej</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(inventoryRows || []).map((inv) => {
                  const prod = Array.isArray(inv.product)
                    ? inv.product[0]
                    : inv.product;
                  const threshold = prod?.low_stock_threshold ?? 10;
                  const isLow = inv.available_quantity <= threshold;
                  return (
                    <tr key={inv.id}>
                      <td className="py-2.5 pr-4">
                        <p className="font-medium">{prod?.name || "—"}</p>
                        <p className="text-xs text-slate-400 font-mono">
                          {prod?.sku}
                        </p>
                      </td>
                      <td className="py-2.5 pr-4">{inv.total_quantity}</td>
                      <td className="py-2.5 pr-4 font-semibold text-[#166534]">
                        {inv.available_quantity}
                      </td>
                      <td className="py-2.5 pr-4">{inv.reserved_quantity}</td>
                      <td className="py-2.5 pr-4">
                        {inv.damaged_quantity} / {inv.rejected_quantity}
                      </td>
                      <td className="py-2.5">
                        <Badge
                          variant={
                            inv.available_quantity === 0
                              ? "danger"
                              : isLow
                                ? "warning"
                                : "success"
                          }
                        >
                          {inv.available_quantity === 0
                            ? "Out of Stock"
                            : isLow
                              ? "Low Stock"
                              : "Healthy"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Stock Movement Ledger</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Change</th>
                  <th className="py-2 pr-4">Prev → New</th>
                  <th className="py-2 pr-4">Notes</th>
                  <th className="py-2">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(movements || []).map((m) => {
                  const prod = Array.isArray(m.product)
                    ? m.product[0]
                    : m.product;
                  return (
                    <tr key={m.id}>
                      <td className="py-2 pr-4 font-medium">
                        {prod?.name || "—"}
                      </td>
                      <td className="py-2 pr-4">
                        <Badge variant="neutral">{m.movement_type}</Badge>
                      </td>
                      <td
                        className={`py-2 pr-4 font-semibold ${
                          m.quantity_change >= 0
                            ? "text-[#16A34A]"
                            : "text-[#DC2626]"
                        }`}
                      >
                        {m.quantity_change >= 0
                          ? `+${m.quantity_change}`
                          : m.quantity_change}
                      </td>
                      <td className="py-2 pr-4">
                        {m.previous_available} → {m.new_available}
                      </td>
                      <td className="py-2 pr-4 text-slate-500">
                        {m.notes || "—"}
                      </td>
                      <td className="py-2 text-slate-400">
                        {formatDateTime(m.created_at)}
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
