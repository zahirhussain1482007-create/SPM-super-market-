import { redirect } from "next/navigation";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/types/database";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: AppRole;
  profile: Profile | null;
}

export function getRoleHomePath(role: AppRole): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "STAFF_GRN":
      return "/staff/grn";
    case "STAFF_FULFILMENT":
      return "/fulfilment/orders";
    case "CUSTOMER":
    default:
      return "/shop";
  }
}

export async function getCurrentUserWithRole(): Promise<AuthenticatedUser | null> {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: roleRow }, { data: profile }] = await Promise.all([
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
  ]);

  const role: AppRole =
    (roleRow?.role as AppRole) ||
    "CUSTOMER";

  return {
    id: user.id,
    email: user.email || "",
    role,
    profile: (profile as Profile) || null,
  };
}

export async function requireRole(
  allowedRoles: AppRole[]
): Promise<AuthenticatedUser> {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    redirect("/auth/login");
  }
  if (!allowedRoles.includes(auth.role)) {
    redirect(getRoleHomePath(auth.role));
  }
  return auth;
}
