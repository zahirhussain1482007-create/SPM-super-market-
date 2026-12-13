import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatINR } from "@/lib/utils";

export default async function AdminOrdersPage() {
  const supabase = await createServerSupabaseClient();
  const { data: orders } = await supabase
    .from("orders")
    .select(
      `
      *,
      customer:customers(full_name, phone)
    `
    )
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">Orders Management</h1>
        <p className="text-sm text-slate-500">
          Monitor all incoming, picking, packed, and delivered online orders.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Online Orders ({orders?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!orders?.length ? (
            <p className="text-sm text-slate-500">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Order No.</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Placed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => {
                    const cust = Array.isArray(o.customer)
                      ? o.customer[0]
                      : o.customer;
                    return (
                      <tr key={o.id}>
                        <td className="py-2.5 pr-4 font-mono font-medium">
                          {o.order_number}
                        </td>
                        <td className="py-2.5 pr-4">
                          {cust?.full_name || "Customer"}
                          <br />
                          <span className="text-xs text-slate-400">
                            {cust?.phone || ""}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4">
                          {o.payment_method} ({o.payment_status})
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-[#166534]">
                          {formatINR(o.total_amount)}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge
                            variant={
                              o.status === "DELIVERED"
                                ? "success"
                                : o.status === "CANCELLED"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {o.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-xs text-slate-500">
                          {formatDateTime(o.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
