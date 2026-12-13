import * as XLSX from "xlsx";

export interface ParsedGrnHeader {
  grn_number: string;
  supplier_name: string;
  supplier_invoice_number: string;
  invoice_date: string;
  received_date: string;
  remarks: string;
}

export interface ParsedGrnItemRow {
  rowNumber: number;
  barcode: string;
  sku: string;
  product_name: string;
  category: string;
  unit: string;
  quantity_received: number;
  quantity_accepted: number;
  quantity_rejected: number;
  purchase_rate: number;
  mrp: number;
  selling_price: number;
  gst_percentage: number;
  batch_number: string;
  expiry_date: string | null;
  remarks: string;
  errors: string[];
  isValid: boolean;
  matchedProductId?: string | null;
  matchedProductName?: string | null;
}

export interface GrnExcelParseResult {
  header: ParsedGrnHeader | null;
  headerErrors: string[];
  items: ParsedGrnItemRow[];
  totalRows: number;
  validRows: number;
  invalidRows: number;
}

export function generateGrnTemplateBuffer(): Buffer {
  const wb = XLSX.utils.book_new();

  const headerRows = [
    [
      "grn_number",
      "supplier_name",
      "supplier_invoice_number",
      "invoice_date",
      "received_date",
      "remarks",
    ],
    [
      "GRN-2026-0001",
      "DEMO - FreshFarm Agro Distributors",
      "INV-FF-1001",
      "2026-12-10",
      "2026-12-13",
      "SAMPLE ROW - Replace with actual GRN header details",
    ],
  ];

  const wsHeader = XLSX.utils.aoa_to_sheet(headerRows);
  wsHeader["!cols"] = [
    { wch: 18 },
    { wch: 36 },
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, wsHeader, "GRN_Header");

  const itemRows = [
    [
      "barcode",
      "sku",
      "product_name",
      "category",
      "unit",
      "quantity_received",
      "quantity_accepted",
      "quantity_rejected",
      "purchase_rate",
      "mrp",
      "selling_price",
      "gst_percentage",
      "batch_number",
      "expiry_date",
      "remarks",
    ],
    [
      "8901000000011",
      "SPM-FV-001",
      "Fresh Organic Tomatoes",
      "Fruits and Vegetables",
      "500 g",
      50,
      48,
      2,
      26.0,
      45.0,
      34.0,
      0,
      "BATCH-TOM-01",
      "2026-12-20",
      "SAMPLE ROW - 2 damaged in transit",
    ],
  ];

  const wsItems = XLSX.utils.aoa_to_sheet(itemRows);
  wsItems["!cols"] = [
    { wch: 16 },
    { wch: 14 },
    { wch: 28 },
    { wch: 22 },
    { wch: 10 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, wsItems, "GRN_Items");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function normalizeDate(val: unknown): string | null {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (!parsed) return null;
    const m = String(parsed.m).padStart(2, "0");
    const d = String(parsed.d).padStart(2, "0");
    return `${parsed.y}-${m}-${d}`;
  }
  const str = String(val).trim();
  if (!str) return null;
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function toNum(val: unknown): number {
  if (val === null || val === undefined || val === "") return NaN;
  const n = Number(val);
  return Number.isFinite(n) ? n : NaN;
}

export function parseAndValidateGrnExcel(buffer: Buffer): GrnExcelParseResult {
  const headerErrors: string[] = [];
  let wb: XLSX.WorkBook;

  try {
    wb = XLSX.read(buffer, { type: "buffer" });
  } catch {
    return {
      header: null,
      headerErrors: ["Invalid or corrupted Excel (.xlsx) file."],
      items: [],
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
    };
  }

  const wsHeader = wb.Sheets["GRN_Header"];
  const wsItems = wb.Sheets["GRN_Items"];

  if (!wsHeader) {
    headerErrors.push('Missing required worksheet "GRN_Header".');
  }
  if (!wsItems) {
    headerErrors.push('Missing required worksheet "GRN_Items".');
  }

  if (!wsHeader || !wsItems) {
    return {
      header: null,
      headerErrors,
      items: [],
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
    };
  }

  const rawHeaders = XLSX.utils.sheet_to_json<Record<string, unknown>>(wsHeader, {
    defval: "",
  });

  let parsedHeader: ParsedGrnHeader | null = null;
  if (rawHeaders.length === 0) {
    headerErrors.push("GRN_Header worksheet has no data row.");
  } else {
    const row = rawHeaders[0];
    const grn_number = String(row.grn_number || "").trim();
    const supplier_name = String(row.supplier_name || "").trim();
    const supplier_invoice_number = String(
      row.supplier_invoice_number || ""
    ).trim();
    const invoice_date = normalizeDate(row.invoice_date);
    const received_date = normalizeDate(row.received_date);
    const remarks = String(row.remarks || "").trim();

    if (!grn_number) headerErrors.push("grn_number is required in GRN_Header.");
    if (!supplier_name)
      headerErrors.push("supplier_name is required in GRN_Header.");
    if (!supplier_invoice_number)
      headerErrors.push("supplier_invoice_number is required in GRN_Header.");
    if (!invoice_date)
      headerErrors.push("invoice_date must be a valid date (YYYY-MM-DD).");
    if (!received_date)
      headerErrors.push("received_date must be a valid date (YYYY-MM-DD).");

    parsedHeader = {
      grn_number,
      supplier_name,
      supplier_invoice_number,
      invoice_date: invoice_date || "",
      received_date: received_date || "",
      remarks,
    };
  }

  const rawItems = XLSX.utils.sheet_to_json<Record<string, unknown>>(wsItems, {
    defval: "",
  });

  const seenBarcodes = new Set<string>();
  const items: ParsedGrnItemRow[] = rawItems.map((row, idx) => {
    const rowNumber = idx + 2;
    const errors: string[] = [];

    const barcode = String(row.barcode || "").trim();
    const sku = String(row.sku || "").trim();
    const product_name = String(row.product_name || "").trim();
    const category = String(row.category || "").trim();
    const unit = String(row.unit || "").trim();
    const batch_number = String(row.batch_number || "").trim();
    const remarks = String(row.remarks || "").trim();

    const quantity_received = toNum(row.quantity_received);
    const quantity_accepted = toNum(row.quantity_accepted);
    const quantity_rejected = toNum(row.quantity_rejected);
    const purchase_rate = toNum(row.purchase_rate);
    const mrp = toNum(row.mrp);
    const selling_price = toNum(row.selling_price);
    const gst_percentage =
      row.gst_percentage === "" ? 0 : toNum(row.gst_percentage);

    let expiry_date: string | null = null;
    if (row.expiry_date !== "" && row.expiry_date !== null && row.expiry_date !== undefined) {
      expiry_date = normalizeDate(row.expiry_date);
      if (!expiry_date) {
        errors.push("Invalid expiry_date format (expected YYYY-MM-DD).");
      }
    }

    if (!barcode && !sku) {
      errors.push("Either barcode or sku is required.");
    }
    if (barcode) {
      if (seenBarcodes.has(barcode)) {
        errors.push(`Duplicate barcode "${barcode}" in uploaded file.`);
      } else {
        seenBarcodes.add(barcode);
      }
    }
    if (!product_name) {
      errors.push("product_name is required.");
    }

    if (
      !Number.isInteger(quantity_received) ||
      quantity_received < 0 ||
      !Number.isInteger(quantity_accepted) ||
      quantity_accepted < 0 ||
      !Number.isInteger(quantity_rejected) ||
      quantity_rejected < 0
    ) {
      errors.push(
        "quantity_received, quantity_accepted, and quantity_rejected must be non-negative integers."
      );
    } else if (quantity_received !== quantity_accepted + quantity_rejected) {
      errors.push(
        `Quantity mismatch: received (${quantity_received}) != accepted (${quantity_accepted}) + rejected (${quantity_rejected}).`
      );
    }

    if (Number.isNaN(purchase_rate) || purchase_rate < 0) {
      errors.push("purchase_rate must be a valid non-negative number.");
    }
    if (Number.isNaN(mrp) || mrp < 0) {
      errors.push("mrp must be a valid non-negative number.");
    }
    if (Number.isNaN(selling_price) || selling_price < 0) {
      errors.push("selling_price must be a valid non-negative number.");
    }
    if (Number.isNaN(gst_percentage) || gst_percentage < 0 || gst_percentage > 100) {
      errors.push("gst_percentage must be between 0 and 100.");
    }

    return {
      rowNumber,
      barcode,
      sku,
      product_name,
      category,
      unit,
      quantity_received: Number.isNaN(quantity_received) ? 0 : quantity_received,
      quantity_accepted: Number.isNaN(quantity_accepted) ? 0 : quantity_accepted,
      quantity_rejected: Number.isNaN(quantity_rejected) ? 0 : quantity_rejected,
      purchase_rate: Number.isNaN(purchase_rate) ? 0 : purchase_rate,
      mrp: Number.isNaN(mrp) ? 0 : mrp,
      selling_price: Number.isNaN(selling_price) ? 0 : selling_price,
      gst_percentage: Number.isNaN(gst_percentage) ? 0 : gst_percentage,
      batch_number,
      expiry_date,
      remarks,
      errors,
      isValid: errors.length === 0,
    };
  });

  if (items.length === 0) {
    headerErrors.push("GRN_Items worksheet contains no product rows.");
  }

  const validRows = items.filter((i) => i.isValid).length;
  const invalidRows = items.length - validRows;

  return {
    header: parsedHeader,
    headerErrors,
    items,
    totalRows: items.length,
    validRows,
    invalidRows,
  };
}
