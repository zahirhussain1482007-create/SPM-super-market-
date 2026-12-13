import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  isGoFrugalConfigured,
  isGoFrugalEnabled,
  runGoFrugalSync,
} from "@/lib/integrations/gofrugal";

const SyncRequestSchema = z.object({
  syncType: z.enum(["PRODUCTS", "STOCK", "ORDERS"]),
});

export async function GET() {
  const auth = await getCurrentUserWithRole();
  if (!auth || !["ADMIN", "STAFF_GRN"].includes(auth.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  const { data: logs } = await supabase
    .from("integration_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(20);

  return NextResponse.json({
    enabled: isGoFrugalEnabled(),
    configured: isGoFrugalConfigured(),
    logs: logs || [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await getCurrentUserWithRole();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = SyncRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid syncType" }, { status: 400 });
  }

  const result = await runGoFrugalSync(parsed.data.syncType, auth.id);
  return NextResponse.json(result);
}
