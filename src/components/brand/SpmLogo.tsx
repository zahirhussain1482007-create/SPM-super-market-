import React from "react";
import { ShoppingBasket } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpmLogoProps {
  className?: string;
  compact?: boolean;
  subtitle?: string;
}

/**
 * Reusable SPM SUPERMARKET brand logo placeholder.
 * Replace the icon/wordmark with the official company SVG or image when ready.
 */
export function SpmLogo({ className, compact = false, subtitle }: SpmLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#166534] text-white shadow-xs">
        <ShoppingBasket className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-bold tracking-tight text-[#166534]">
              SPM
            </span>
            <span className="text-base font-semibold tracking-tight text-[#17251D]">
              SUPERMARKET
            </span>
          </div>
          {subtitle && (
            <p className="text-[11px] font-medium text-slate-500">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
}
