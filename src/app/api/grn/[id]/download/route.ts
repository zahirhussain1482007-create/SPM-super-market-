import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { data: grn, error } = await supabase
    .from("grns")
    .select("excel_file_path, excel_file_name")
    .eq("id", id)
    .single();

  if (error || !grn || !grn.excel_file_path) {
    return NextResponse.json(
      { error: "No uploaded Excel document found for this GRN." },
      { status: 404 }
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("grn-documents")
    .createSignedUrl(grn.excel_file_path, 60);

  if (signError || !signed) {
    return NextResponse.json(
      { error: signError?.message || "Could not generate download link." },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
