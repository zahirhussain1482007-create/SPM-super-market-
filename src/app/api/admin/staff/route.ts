import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import {
  createAdminClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

const CreateStaffSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "STAFF_GRN", "STAFF_FULFILMENT"]),
});

const UpdateStaffSchema = z.object({
  user_id: z.string().uuid(),
  role: z.enum(["ADMIN", "STAFF_GRN", "STAFF_FULFILMENT"]).optional(),
  is_active: z.boolean().optional(),
});

export async function GET() {
  const auth = await getCurrentUserWithRole();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("user_roles")
    .select(
      `
      role,
      profile:profiles!user_roles_user_id_fkey(*)
    `
    )
    .in("role", ["ADMIN", "STAFF_GRN", "STAFF_FULFILMENT"]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ staff: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = CreateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid staff details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { full_name, email, phone, password, role } = parsed.data;

  try {
    const adminClient = createAdminClient();
    const { data: created, error } = await adminClient.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
      user_metadata: {
        full_name: full_name.trim(),
        phone: phone?.trim() || null,
        role,
      },
    });

    if (error || !created.user) {
      return NextResponse.json(
        { error: error?.message || "Failed to create staff user." },
        { status: 400 }
      );
    }

    // Roles are assigned server-side only (signup trigger always yields CUSTOMER)
    await adminClient
      .from("user_roles")
      .upsert(
        { user_id: created.user.id, role, assigned_by: auth.id },
        { onConflict: "user_id" }
      );
    await adminClient.from("customers").delete().eq("user_id", created.user.id);

    await adminClient.from("activity_logs").insert({
      actor_id: auth.id,
      actor_role: auth.role,
      action: "STAFF_ACCOUNT_CREATED",
      entity_type: "USER",
      entity_id: created.user.id,
      metadata: { email, role },
    });

    return NextResponse.json({ user: created.user }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "SUPABASE_SERVICE_ROLE_KEY is required to create staff accounts.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = UpdateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const { user_id, role, is_active } = parsed.data;

  if (role) {
    await supabase
      .from("user_roles")
      .update({ role, assigned_by: auth.id })
      .eq("user_id", user_id);
  }

  if (typeof is_active === "boolean") {
    await supabase
      .from("profiles")
      .update({ is_active })
      .eq("id", user_id);
  }

  return NextResponse.json({ success: true });
}
