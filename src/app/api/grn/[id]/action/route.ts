import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GrnStatus } from "@/types/database";

const ActionSchema = z.object({
  action: z.enum([
    "SUBMIT",
    "UNDER_REVIEW",
    "APPROVE",
    "REJECT",
    "RETURN",
    "READY_FOR_POSTING",
    "POST",
  ]),
  reason: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const { action, reason } = parsed.data;
  const adminOnlyActions = [
    "UNDER_REVIEW",
    "APPROVE",
    "REJECT",
    "RETURN",
    "READY_FOR_POSTING",
    "POST",
  ];
  if (adminOnlyActions.includes(action) && auth.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only Admin can perform approval or stock posting actions." },
      { status: 403 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: grn, error: fetchError } = await supabase
    .from("grns")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchError || !grn) {
    return NextResponse.json({ error: "GRN not found" }, { status: 404 });
  }

  if (action === "POST") {
    const { data: result, error: rpcError } = await supabase.rpc(
      "post_grn_to_inventory",
      {
        p_grn_id: id,
        p_actor_id: auth.id,
      }
    );

    if (rpcError) {
      return NextResponse.json({ error: rpcError.message }, { status: 400 });
    }
    return NextResponse.json({ success: true, result });
  }

  const statusMap: Record<string, GrnStatus> = {
    SUBMIT: "SUBMITTED",
    UNDER_REVIEW: "UNDER_REVIEW",
    APPROVE: "APPROVED",
    REJECT: "REJECTED",
    RETURN: "RETURNED",
    READY_FOR_POSTING: "READY_FOR_POSTING",
  };

  const nextStatus = statusMap[action];
  const updateFields: Record<string, unknown> = { status: nextStatus };

  if (action === "SUBMIT") {
    updateFields.submitted_at = new Date().toISOString();
  }
  if (action === "APPROVE") {
    updateFields.approved_by = auth.id;
    updateFields.approved_at = new Date().toISOString();
  }

  const { data: updated, error: updateError } = await supabase
    .from("grns")
    .update(updateFields)
    .eq("id", id)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  await Promise.all([
    supabase.from("grn_approvals").insert({
      grn_id: id,
      action,
      from_status: grn.status,
      to_status: nextStatus,
      reason: reason || null,
      actor_id: auth.id,
    }),
    supabase.from("activity_logs").insert({
      actor_id: auth.id,
      actor_role: auth.role,
      action: `GRN_${action}`,
      entity_type: "GRN",
      entity_id: id,
      metadata: {
        grn_number: grn.grn_number,
        from: grn.status,
        to: nextStatus,
        reason,
      },
    }),
  ]);

  return NextResponse.json({ success: true, grn: updated });
}
