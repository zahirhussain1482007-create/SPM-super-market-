import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "danger"
    | "warning";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#16A34A] text-white hover:bg-[#15803D] shadow-xs border border-transparent",
      secondary:
        "bg-[#166534] text-white hover:bg-[#14532D] shadow-xs border border-transparent",
      outline:
        "bg-white text-[#17251D] border border-slate-200 hover:bg-[#F0FDF4] hover:border-[#16A34A]/40",
      ghost: "bg-transparent text-[#17251D] hover:bg-[#F0FDF4]",
      danger: "bg-[#DC2626] text-white hover:bg-red-700 border border-transparent",
      warning:
        "bg-[#D97706] text-white hover:bg-amber-700 border border-transparent",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg",
      md: "h-10 px-4 text-sm rounded-xl",
      lg: "h-11 px-6 text-base rounded-xl",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
