import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface GoFrugalProductPayload {
  itemId: string;
  itemCode: string; // SKU
  barcode?: string;
  itemName: string;
  mrp: number;
  sellingPrice: number;
  gstPercentage?: number;
  stockQty?: number;
}

export function isGoFrugalEnabled(): boolean {
  return process.env.GOFRUGAL_ENABLED === "true";
}

export function isGoFrugalConfigured(): boolean {
  return Boolean(
    process.env.GOFRUGAL_API_URL &&
      process.env.GOFRUGAL_API_KEY &&
      process.env.GOFRUGAL_HQ_ID
  );
}

/**
 * Server-side GoFrugal connector.
 * Operates safely in standby mode when GoFrugal credentials are absent.
 * Never overwrites Supabase-owned product_images, descriptions, or approval statuses.
 */
export async function runGoFrugalSync(
  syncType: "PRODUCTS" | "STOCK" | "ORDERS",
  actorId: string
): Promise<{ ok: boolean; message: string }> {
  const supabase = await createServerSupabaseClient();
  const idempotencyKey = `gf-${syncType.toLowerCase()}-${new Date().toISOString().slice(0, 13)}`;

  if (!isGoFrugalEnabled() || !isGoFrugalConfigured()) {
    await supabase.from("integration_logs").insert({
      provider: "GOFRUGAL",
      sync_type: syncType,
      status: "SKIPPED_STANDBY",
      records_processed: 0,
      records_failed: 0,
      error_message:
        "GoFrugal credentials not configured. Running in standalone Supabase MVP mode.",
      idempotency_key: idempotencyKey,
      created_by: actorId,
    });

    return {
      ok: false,
      message:
        "GoFrugal is in standby mode (GOFRUGAL_ENABLED=false or credentials missing). MVP continues using Supabase.",
    };
  }

  try {
    const baseUrl = process.env.GOFRUGAL_API_URL!;
    const apiKey = process.env.GOFRUGAL_API_KEY!;
    const hqId = process.env.GOFRUGAL_HQ_ID!;

    const endpoint =
      syncType === "PRODUCTS"
        ? `${baseUrl}/items`
        : syncType === "STOCK"
          ? `${baseUrl}/stock`
          : `${baseUrl}/sales-orders`;

    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        "X-Auth-Token": apiKey,
        "X-HQ-Id": hqId,
        "X-Idempotency-Key": idempotencyKey,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const errText = await res.text();
      await supabase.from("integration_logs").insert({
        provider: "GOFRUGAL",
        sync_type: syncType,
        status: "FAILED",
        records_processed: 0,
        records_failed: 1,
        error_message: `GoFrugal API returned ${res.status}: ${errText.slice(0, 200)}`,
        idempotency_key: idempotencyKey,
        created_by: actorId,
      });

      return {
        ok: false,
        message: `GoFrugal sync failed with HTTP ${res.status}.`,
      };
    }

    const data = await res.json();
    let processed = 0;

    if (syncType === "PRODUCTS" && Array.isArray(data?.items)) {
      for (const item of data.items as GoFrugalProductPayload[]) {
        // Match by stable GoFrugal product ID, SKU, or barcode — never by name alone
        const { data: existing } = await supabase
          .from("products")
          .select("id")
          .or(
            `gofrugal_product_id.eq.${item.itemId},sku.eq.${item.itemCode}${item.barcode ? `,barcode.eq.${item.barcode}` : ""}`
          )
          .maybeSingle();

        if (existing) {
          // Update price/ID mapping WITHOUT overwriting description or images
          await supabase
            .from("products")
            .update({
              gofrugal_product_id: item.itemId,
              mrp: item.mrp,
              selling_price: item.sellingPrice,
              gst_percentage: item.gstPercentage ?? 0,
            })
            .eq("id", existing.id);
        } else {
          await supabase.from("products").insert({
            gofrugal_product_id: item.itemId,
            sku: item.itemCode,
            barcode: item.barcode || null,
            name: item.itemName,
            slug: `${item.itemCode.toLowerCase()}-${Date.now().toString(36)}`,
            mrp: item.mrp,
            selling_price: item.sellingPrice,
            gst_percentage: item.gstPercentage ?? 0,
            is_active: true,
            is_ecommerce_visible: false, // Requires image/catalogue review
          });
        }
        processed++;
      }
    }

    await supabase.from("integration_logs").insert({
      provider: "GOFRUGAL",
      sync_type: syncType,
      status: "SUCCESS",
      records_processed: processed,
      records_failed: 0,
      idempotency_key: idempotencyKey,
      created_by: actorId,
    });

    return {
      ok: true,
      message: `GoFrugal ${syncType} sync completed (${processed} records processed).`,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown GoFrugal sync error";
    await supabase.from("integration_logs").insert({
      provider: "GOFRUGAL",
      sync_type: syncType,
      status: "FAILED",
      records_processed: 0,
      records_failed: 1,
      error_message: message,
      idempotency_key: idempotencyKey,
      created_by: actorId,
    });
    return { ok: false, message };
  }
}
