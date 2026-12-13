import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function AdminReportsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: logs } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(60);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Reports &amp; Audit Logs
        </h1>
        <p className="text-sm text-slate-500">
          Complete audit trail across GRN approvals, inventory postings,
          orders, and staff actions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Activity Audit Trail</CardTitle>
        </CardHeader>
        <CardContent>
          {!logs?.length ? (
            <p className="text-sm text-slate-500">No audit logs yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Entity</th>
                    <th className="py-2 pr-4">Details</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-4">
                        <Badge>{l.action}</Badge>
                      </td>
                      <td className="py-2 pr-4">{l.actor_role || "SYSTEM"}</td>
                      <td className="py-2 pr-4 font-mono">
                        {l.entity_type} {l.entity_id?.slice(0, 8)}
                      </td>
                      <td className="py-2 pr-4 text-slate-500 max-w-xs truncate">
                        {l.metadata ? JSON.stringify(l.metadata) : "—"}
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
