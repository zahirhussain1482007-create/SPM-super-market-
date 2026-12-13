import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert decimal rupees to integer paise to avoid floating-point arithmetic errors.
 */
export function toPaise(amount: number): number {
  return Math.round((Number(amount) || 0) * 100);
}

/**
 * Convert integer paise back to decimal rupees (2 decimal places).
 */
export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function computeDiscountPercent(mrp: number, sellingPrice: number): number {
  const mrpP = toPaise(mrp);
  const spP = toPaise(sellingPrice);
  if (mrpP <= 0 || spP >= mrpP) return 0;
  return Math.round(((mrpP - spP) * 100) / mrpP);
}
