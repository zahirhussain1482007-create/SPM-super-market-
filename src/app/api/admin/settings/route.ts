import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ settings: data });
}

export async function PATCH(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const supabase = await createServerSupabaseClient();

  const { data: existing } = await supabase
    .from("store_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      { error: "Store settings record not initialized." },
      { status: 404 }
    );
  }

  const { data, error } = await supabase
    .from("store_settings")
    .update({
      ...body,
      updated_by: auth.id,
    })
    .eq("id", existing.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("activity_logs").insert({
    actor_id: auth.id,
    actor_role: auth.role,
    action: "STORE_SETTINGS_UPDATED",
    entity_type: "STORE_SETTINGS",
    entity_id: existing.id,
  });

  return NextResponse.json({ settings: data });
}
