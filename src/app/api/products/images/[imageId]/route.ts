import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ReviewImageSchema = z.object({
  approval_status: z.enum([
    "APPROVED",
    "REJECTED",
    "REPLACEMENT_REQUESTED",
  ]),
  rejection_reason: z.string().optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ imageId: string }> }
) {
  const auth = await getCurrentUserWithRole();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only Admin can approve or reject product images." },
      { status: 403 }
    );
  }

  const { imageId } = await context.params;
  const body = await req.json();
  const parsed = ReviewImageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const { data: updated, error } = await supabase
    .from("product_images")
    .update({
      approval_status: parsed.data.approval_status,
      rejection_reason: parsed.data.rejection_reason || null,
      reviewed_by: auth.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", imageId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("activity_logs").insert({
    actor_id: auth.id,
    actor_role: auth.role,
    action: `PRODUCT_IMAGE_${parsed.data.approval_status}`,
    entity_type: "PRODUCT_IMAGE",
    entity_id: imageId,
    metadata: { reason: parsed.data.rejection_reason || null },
  });

  return NextResponse.json({ image: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ imageId: string }> }
) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { imageId } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: img } = await supabase
    .from("product_images")
    .select("storage_path")
    .eq("id", imageId)
    .single();

  if (img?.storage_path) {
    await supabase.storage.from("product-images").remove([img.storage_path]);
  }

  const { error } = await supabase
    .from("product_images")
    .delete()
    .eq("id", imageId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
