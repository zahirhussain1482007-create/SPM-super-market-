import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const SupplierSchema = z.object({
  name: z.string().min(2),
  code: z.string().optional().nullable(),
  contact_person: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  gstin: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("suppliers")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ suppliers: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = SupplierSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid supplier data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const s = parsed.data;
  const { data, error } = await supabase
    .from("suppliers")
    .insert({
      name: s.name.trim(),
      code: s.code?.trim() || null,
      contact_person: s.contact_person?.trim() || null,
      phone: s.phone?.trim() || null,
      email: s.email?.trim() || null,
      gstin: s.gstin?.trim() || null,
      address: s.address?.trim() || null,
      created_by: auth.id,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ supplier: data }, { status: 201 });
}
