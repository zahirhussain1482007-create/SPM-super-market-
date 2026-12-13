import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const PickSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().uuid(),
      quantity_picked: z.number().int().nonnegative(),
      is_unavailable: z.boolean(),
      substitution_note: z.string().optional().nullable(),
    })
  ),
});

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
  const parsed = PickSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid pick payload" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  for (const item of parsed.data.items) {
    await supabase
      .from("order_items")
      .update({
        quantity_picked: item.quantity_picked,
        is_unavailable: item.is_unavailable,
        substitution_note: item.substitution_note || null,
      })
      .eq("id", item.id)
      .eq("order_id", id);
  }

  return NextResponse.json({ success: true });
}
