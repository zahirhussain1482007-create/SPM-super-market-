"use client";

import React from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  Heart,
  HelpCircle,
  Info,
  MapPin,
  Package,
  ShieldCheck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { LogoutButton } from "@/components/auth/LogoutButton";
import type { AppRole } from "@/types/database";

export function MobileProfileView({
  fullName,
  email,
  phone,
  role,
}: {
  fullName: string;
  email: string;
  phone: string | null;
  role: AppRole;
}) {
  const { wishlist, deliveryArea } = useCart();
  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const menuRows = [
    {
      label: "My Orders",
      sub: "Track active & past grocery orders",
      href: "/shop/orders",
      icon: Package,
    },
    {
      label: "Saved Addresses",
      sub: deliveryArea,
      href: "/shop/checkout",
      icon: MapPin,
    },
    {
      label: "Wishlist",
      sub: `${wishlist.length} saved ${wishlist.length === 1 ? "item" : "items"}`,
      href: "/shop/products",
      icon: Heart,
    },
    {
      label: "Notifications",
      sub: "Order updates & fresh deals",
      href: "/shop/orders",
      icon: Bell,
    },
    {
      label: "Help & Support",
      sub: "Call or message SPM Supermarket",
      href: "/shop/orders",
      icon: HelpCircle,
    },
    {
      label: "About SPM Supermarket",
      sub: "Fresh groceries delivered daily",
      href: "/shop",
      icon: Info,
    },
  ];

  return (
    <div className="md:hidden space-y-5">
      {/* Header & Avatar Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#123D2B] to-[#176B4A] p-5 text-white shadow-[0_10px_24px_rgba(18,61,43,0.2)]">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#E1F2E8] text-[#123D2B] text-xl font-extrabold ring-4 ring-white/20">
            {initials || "SP"}
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold truncate">{fullName}</h1>
            <p className="text-xs text-[#E1F2E8] truncate">{email}</p>
            {phone && (
              <p className="text-xs text-[#E1F2E8]/80 mt-0.5">{phone}</p>
            )}
          </div>
        </div>

        {role !== "CUSTOMER" && (
          <Link
            href={
              role === "ADMIN"
                ? "/admin/dashboard"
                : role === "STAFF_GRN"
                  ? "/staff/grn"
                  : "/fulfilment/orders"
            }
            className="mt-4 flex items-center justify-between rounded-2xl bg-white/15 px-3.5 py-2.5 text-xs font-bold text-white"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#E1F2E8]" />
              Open {role.replace("_", " ")} Portal
            </span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </section>

      {/* Menu List */}
      <section className="rounded-3xl border border-[#E7EDE7] bg-white divide-y divide-[#F0F8F2] overflow-hidden shadow-[0_2px_10px_rgba(18,61,43,0.04)]">
        {menuRows.map((row) => {
          const Icon = row.icon;
          return (
            <Link
              key={row.label}
              href={row.href}
              className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] active:bg-[#F0F8F2] transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F0F8F2] text-[#123D2B]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17251D]">
                    {row.label}
                  </p>
                  <p className="text-xs text-[#738078] truncate">{row.sub}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#738078] shrink-0" />
            </Link>
          );
        })}
      </section>

      {/* Logout */}
      <div className="pt-1">
        <LogoutButton className="w-full h-12 rounded-2xl border-[#E7EDE7] text-sm font-bold text-red-600 hover:bg-red-50" />
      </div>
    </div>
  );
}
