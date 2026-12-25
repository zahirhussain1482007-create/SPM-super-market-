import fs from "node:fs";
import path from "node:path";
import XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found");
  }
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseGst(val) {
  if (val === null || val === undefined || val === "") return 0;
  if (typeof val === "number" && Number.isFinite(val)) return val;
  const m = String(val).trim().match(/(\d+(?:\.\d+)?)\s*%/);
  if (m) {
    const n = Number(m[1]);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
  }
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}

function parseMoney(val) {
  const n = Number(String(val ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const excelPath =
    process.argv[2] ||
    "C:\\Users\\user 1\\Downloads\\1_Product_Li_t_List_V.1_1_2026_12_20_161808.xls";

  console.log("Reading Excel:", excelPath);
  const wb = XLSX.readFile(excelPath);
  const sheetName = wb.SheetNames.includes("Sheet 1") ? "Sheet 1" : wb.SheetNames[0];
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: "" });

  let headerIdx = -1;
  for (let i = 0; i < Math.min(aoa.length, 20); i++) {
    const lower = aoa[i].map((c) => String(c ?? "").trim().toLowerCase());
    if (lower.includes("item code") && lower.includes("item name")) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) throw new Error("Header row not found");

  const headers = aoa[headerIdx].map((c) => String(c ?? "").trim().toLowerCase());
  const col = (name) => headers.indexOf(name.toLowerCase());

  const idxType = col("producttype");
  const idxCode = col("item code");
  const idxName = col("item name");
  const idxHsn = col("hsn code");
  const idxBarcode = col("upc_ean code");
  const idxDist = col("main distributor");
  const idxCost = col("cost");
  const idxSelling = col("selling");
  const idxMrp = col("m.r.p");
  const idxStock = col("total stock");
  const idxGst = col("gst tax description");

  const seenSkus = new Set();
  const seenBarcodes = new Set();
  const rows = [];
  let skipped = 0;

  for (let r = headerIdx + 1; r < aoa.length; r++) {
    const row = aoa[r];
    const itemCode = String(row?.[idxCode] ?? "").trim();
    const itemName = String(row?.[idxName] ?? "").trim();
    if (!itemCode || !itemName || seenSkus.has(itemCode)) {
      skipped++;
      continue;
    }
    seenSkus.add(itemCode);

    let barcode = String(row?.[idxBarcode] ?? "").trim();
    if (barcode && seenBarcodes.has(barcode)) {
      barcode = "";
    } else if (barcode) {
      seenBarcodes.add(barcode);
    }

    const dist = String(row?.[idxDist] ?? "").trim();
    const mainDistributor = dist && dist.toUpperCase() !== "NA" ? dist : null;
    const cost = parseMoney(row?.[idxCost]);
    const sellingPrice = parseMoney(row?.[idxSelling]);
    const mrpRaw = parseMoney(row?.[idxMrp]);
    const mrp = mrpRaw > 0 ? mrpRaw : sellingPrice;
    const rawStock = Number(String(row?.[idxStock] ?? "0").replace(/,/g, "").trim());
    const totalStock = Number.isFinite(rawStock) ? Math.max(0, Math.round(rawStock)) : 0;

    rows.push({
      productType: String(row?.[idxType] ?? "").trim() || "General",
      itemCode,
      itemName,
      hsnCode: String(row?.[idxHsn] ?? "").trim() || null,
      barcode: barcode || null,
      mainDistributor,
      cost,
      sellingPrice,
      mrp,
      totalStock,
      gstPercentage: parseGst(row?.[idxGst]),
    });
  }

  console.log(`Parsed ${rows.length} unique products (skipped ${skipped} summary/blank/duplicate rows).`);

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Categories
  const { data: existingCats, error: catFetchErr } = await supabase
    .from("categories")
    .select("id, name, slug");
  if (catFetchErr) throw catFetchErr;

  const categoryByName = new Map();
  const usedSlugs = new Set();
  for (const c of existingCats || []) {
    categoryByName.set(c.name.trim().toLowerCase(), c.id);
    usedSlugs.add(c.slug);
  }

  const uniqueCatNames = Array.from(new Set(rows.map((r) => r.productType)));
  const catsToInsert = [];
  for (const name of uniqueCatNames) {
    if (categoryByName.has(name.toLowerCase())) continue;
    const base = slugify(name) || "category";
    let candidate = base;
    let n = 2;
    while (usedSlugs.has(candidate)) candidate = `${base}-${n++}`;
    usedSlugs.add(candidate);
    catsToInsert.push({
      name,
      slug: candidate,
      description: `${name} products imported from GoFrugal catalogue`,
      is_active: true,
    });
  }

  if (catsToInsert.length > 0) {
    for (let i = 0; i < catsToInsert.length; i += 200) {
      const chunk = catsToInsert.slice(i, i + 200);
      const { data: inserted, error } = await supabase
        .from("categories")
        .upsert(chunk, { onConflict: "name" })
        .select("id, name");
      if (error) throw error;
      for (const c of inserted || []) {
        categoryByName.set(c.name.trim().toLowerCase(), c.id);
      }
    }
  }
  console.log(`Categories ready: ${categoryByName.size} (newly inserted: ${catsToInsert.length})`);

  // 2. Existing barcodes check
  const { data: existingProds } = await supabase
    .from("products")
    .select("sku, barcode");
  const barcodeOwner = new Map();
  for (const p of existingProds || []) {
    if (p.barcode) barcodeOwner.set(p.barcode, p.sku);
  }

  // 3. Batch upsert products & inventory
  const BATCH_SIZE = 200;
  let productsUpserted = 0;
  let inventoryUpserted = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    const prodPayloads = chunk.map((r) => {
      let safeBarcode = r.barcode;
      if (safeBarcode) {
        const owner = barcodeOwner.get(safeBarcode);
        if (owner && owner !== r.itemCode) {
          safeBarcode = null;
        } else {
          barcodeOwner.set(safeBarcode, r.itemCode);
        }
      }
      const descParts = [];
      if (r.hsnCode) descParts.push(`HSN: ${r.hsnCode}`);
      if (r.mainDistributor) descParts.push(`Distributor: ${r.mainDistributor}`);
      if (r.cost > 0) descParts.push(`Cost: ₹${r.cost.toFixed(2)}`);

      return {
        gofrugal_product_id: r.itemCode,
        sku: r.itemCode,
        barcode: safeBarcode,
        name: r.itemName,
        slug: `${slugify(r.itemName) || "product"}-${slugify(r.itemCode) || r.itemCode.toLowerCase()}`.slice(0, 180),
        category_id: categoryByName.get(r.productType.toLowerCase()) || null,
        brand: r.mainDistributor,
        unit: "1 pc",
        mrp: r.mrp,
        selling_price: r.sellingPrice,
        gst_percentage: r.gstPercentage,
        description: descParts.length > 0 ? descParts.join(" | ") : null,
        is_active: true,
        is_ecommerce_visible: true,
      };
    });

    const { data: upsertedProds, error: prodErr } = await supabase
      .from("products")
      .upsert(prodPayloads, { onConflict: "sku" })
      .select("id, sku");
    if (prodErr) {
      throw new Error(`Batch ${i / BATCH_SIZE + 1} products error: ${prodErr.message}`);
    }

    const skuToId = new Map((upsertedProds || []).map((p) => [p.sku, p.id]));
    productsUpserted += (upsertedProds || []).length;

    const invPayloads = chunk
      .map((r) => {
        const pid = skuToId.get(r.itemCode);
        if (!pid) return null;
        return {
          product_id: pid,
          total_quantity: r.totalStock,
          available_quantity: r.totalStock,
        };
      })
      .filter(Boolean);

    if (invPayloads.length > 0) {
      const { error: invErr } = await supabase
        .from("inventory")
        .upsert(invPayloads, { onConflict: "product_id" });
      if (invErr) {
        throw new Error(`Batch ${i / BATCH_SIZE + 1} inventory error: ${invErr.message}`);
      }
      inventoryUpserted += invPayloads.length;
    }
  }

  console.log(`Done! Products upserted: ${productsUpserted}, Inventory upserted: ${inventoryUpserted}`);
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
