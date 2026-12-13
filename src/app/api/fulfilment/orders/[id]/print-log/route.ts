import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_FULFILMENT"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const supabase = await createServerSupabaseClient();

  await supabase.from("activity_logs").insert({
    actor_id: auth.id,
    actor_role: auth.role,
    action: "DOCUMENT_PRINTED",
    entity_type: "ORDER",
    entity_id: id,
    metadata: {
      document_type: body.documentType || "PACKING_SLIP",
      format: body.format || "A4",
    },
  });

  return NextResponse.json({ success: true });
}
