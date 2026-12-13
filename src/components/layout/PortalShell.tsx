"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { SpmLogo } from "@/components/brand/SpmLogo";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/types/database";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface PortalShellProps {
  portalTitle: string;
  role: AppRole;
  userName: string;
  userEmail: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function PortalShell({
  portalTitle,
  role,
  userName,
  userEmail,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const roleLabels: Record<AppRole, string> = {
    ADMIN: "Administrator",
    STAFF_GRN: "Staff 1 • GRN & Catalogue",
    STAFF_FULFILMENT: "Staff 2 • Fulfilment",
    CUSTOMER: "Customer",
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAF9] text-[#17251D]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center px-5 border-b border-slate-100">
          <Link href={navItems[0]?.href || "/"}>
            <SpmLogo subtitle={portalTitle} />
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin/dashboard" &&
                item.href !== "/staff/grn" &&
                item.href !== "/fulfilment/orders" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#F0FDF4] text-[#166534] border border-[#16A34A]/20"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#17251D]"
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 p-4 space-y-3">
          <div className="rounded-xl bg-[#F8FAF9] p-3 border border-slate-100">
            <p className="text-xs font-semibold text-[#166534]">
              {roleLabels[role]}
            </p>
            <p className="text-sm font-medium text-[#17251D] truncate mt-0.5">
              {userName}
            </p>
            <p className="text-xs text-slate-500 truncate">{userEmail}</p>
          </div>
          <LogoutButton className="w-full" />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-full flex-col bg-white h-full border-r border-slate-200">
            <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100">
              <SpmLogo subtitle={portalTitle} />
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#F0FDF4] text-[#166534] border border-[#16A34A]/20"
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-slate-100 p-4">
              <LogoutButton className="w-full" />
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#166534] lg:hidden">
              {portalTitle}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {role === "ADMIN" && (
              <div className="hidden md:flex items-center gap-1.5 text-xs">
                <Link
                  href="/admin/dashboard"
                  className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 hover:bg-[#F0FDF4] hover:text-[#166534]"
                >
                  Admin
                </Link>
                <Link
                  href="/staff/grn"
                  className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 hover:bg-[#F0FDF4] hover:text-[#166534]"
                >
                  Staff 1
                </Link>
                <Link
                  href="/fulfilment/orders"
                  className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 hover:bg-[#F0FDF4] hover:text-[#166534]"
                >
                  Staff 2
                </Link>
              </div>
            )}
            <Link
              href="/shop"
              className="text-xs font-medium text-[#16A34A] hover:underline whitespace-nowrap"
            >
              Storefront →
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
