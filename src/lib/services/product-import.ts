import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/utils";
import type { ParsedGoFrugalProductRow } from "./grn-excel";

export interface BulkProductImportSummary {
  totalParsed: number;
  categoriesCreatedOrMatched: number;
  productsUpserted: number;
  inventoryUpserted: number;
  batchesProcessed: number;
  errors: string[];
}

export async function importGoFrugalProducts(
  adminClient: SupabaseClient,
  rows: ParsedGoFrugalProductRow[],
  options: { makeEcommerceVisible?: boolean } = {}
): Promise<BulkProductImportSummary> {
  const makeEcommerceVisible = options.makeEcommerceVisible ?? true;
  const errors: string[] = [];

  if (rows.length === 0) {
    return {
      totalParsed: 0,
      categoriesCreatedOrMatched: 0,
      productsUpserted: 0,
      inventoryUpserted: 0,
      batchesProcessed: 0,
      errors: [],
    };
  }

  // 1. Upsert categories from PRODUCTTYPE
  const uniqueCategoryNames = Array.from(
    new Set(rows.map((r) => r.productType.trim() || "General"))
  );

  const { data: existingCategories, error: catFetchErr } = await adminClient
    .from("categories")
    .select("id, name, slug");

  if (catFetchErr) {
    throw new Error(`Failed to load categories: ${catFetchErr.message}`);
  }

  const categoryByName = new Map<string, string>();
  const usedCategorySlugs = new Set<string>();
  for (const c of existingCategories || []) {
    categoryByName.set(c.name.trim().toLowerCase(), c.id);
    usedCategorySlugs.add(c.slug);
  }

  const categoriesToInsert: Array<{
    name: string;
    slug: string;
    description: string;
    is_active: boolean;
  }> = [];

  for (const name of uniqueCategoryNames) {
    if (categoryByName.has(name.toLowerCase())) continue;
    const baseSlug = slugify(name) || "category";
    let candidate = baseSlug;
    let counter = 2;
    while (usedCategorySlugs.has(candidate)) {
      candidate = `${baseSlug}-${counter++}`;
    }
    usedCategorySlugs.add(candidate);
    categoriesToInsert.push({
      name,
      slug: candidate,
      description: `${name} products imported from GoFrugal catalogue`,
      is_active: true,
    });
  }

  if (categoriesToInsert.length > 0) {
    for (let i = 0; i < categoriesToInsert.length; i += 200) {
      const chunk = categoriesToInsert.slice(i, i + 200);
      const { data: insertedCats, error: catInsertErr } = await adminClient
        .from("categories")
        .upsert(chunk, { onConflict: "name" })
        .select("id, name");
      if (catInsertErr) {
        throw new Error(`Failed to upsert categories: ${catInsertErr.message}`);
      }
      for (const c of insertedCats || []) {
        categoryByName.set(c.name.trim().toLowerCase(), c.id);
      }
    }
  }

  // 2. Load existing SKUs & Barcodes to prevent unique constraint collisions
  const { data: existingProducts } = await adminClient
    .from("products")
    .select("sku, barcode");

  const existingBarcodeOwner = new Map<string, string>();
  for (const p of existingProducts || []) {
    if (p.barcode) {
      existingBarcodeOwner.set(p.barcode, p.sku);
    }
  }

  // 3. Batch upsert products & inventory (without images)
  const BATCH_SIZE = 200;
  let productsUpserted = 0;
  let inventoryUpserted = 0;
  let batchesProcessed = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    batchesProcessed++;

    const productPayloads = chunk.map((r) => {
      const categoryId =
        categoryByName.get((r.productType.trim() || "General").toLowerCase()) ||
        null;

      let safeBarcode = r.barcode;
      if (safeBarcode) {
        const ownerSku = existingBarcodeOwner.get(safeBarcode);
        if (ownerSku && ownerSku !== r.itemCode) {
          safeBarcode = null;
        } else {
          existingBarcodeOwner.set(safeBarcode, r.itemCode);
        }
      }

      const descParts: string[] = [];
      if (r.hsnCode) descParts.push(`HSN: ${r.hsnCode}`);
      if (r.mainDistributor) descParts.push(`Distributor: ${r.mainDistributor}`);
      if (r.cost > 0) descParts.push(`Cost: ₹${r.cost.toFixed(2)}`);

      const baseSlug = slugify(r.itemName) || "product";
      const codeSlug = slugify(r.itemCode) || r.itemCode.toLowerCase();

      return {
        gofrugal_product_id: r.itemCode,
        sku: r.itemCode,
        barcode: safeBarcode,
        name: r.itemName,
        slug: `${baseSlug}-${codeSlug}`.slice(0, 180),
        category_id: categoryId,
        brand: r.mainDistributor,
        unit: "1 pc",
        mrp: r.mrp,
        selling_price: r.sellingPrice,
        gst_percentage: r.gstPercentage,
        description: descParts.length > 0 ? descParts.join(" | ") : null,
        is_active: true,
        is_ecommerce_visible: makeEcommerceVisible,
      };
    });

    const { data: upsertedProds, error: prodErr } = await adminClient
      .from("products")
      .upsert(productPayloads, { onConflict: "sku" })
      .select("id, sku");

    if (prodErr) {
      errors.push(`Batch ${batchesProcessed} products error: ${prodErr.message}`);
      continue;
    }

    const skuToId = new Map<string, string>();
    for (const p of upsertedProds || []) {
      skuToId.set(p.sku, p.id);
    }
    productsUpserted += (upsertedProds || []).length;

    const inventoryPayloads = chunk
      .map((r) => {
        const productId = skuToId.get(r.itemCode);
        if (!productId) return null;
        return {
          product_id: productId,
          total_quantity: r.totalStock,
          available_quantity: r.totalStock,
        };
      })
      .filter(
        (x): x is { product_id: string; total_quantity: number; available_quantity: number } =>
          x !== null
      );

    if (inventoryPayloads.length > 0) {
      const { error: invErr } = await adminClient
        .from("inventory")
        .upsert(inventoryPayloads, { onConflict: "product_id" });
      if (invErr) {
        errors.push(`Batch ${batchesProcessed} inventory error: ${invErr.message}`);
      } else {
        inventoryUpserted += inventoryPayloads.length;
      }
    }
  }

  return {
    totalParsed: rows.length,
    categoriesCreatedOrMatched: categoryByName.size,
    productsUpserted,
    inventoryUpserted,
    batchesProcessed,
    errors,
  };
}
