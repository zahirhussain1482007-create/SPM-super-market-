import React from "react";
import {
  ClipboardList,
  FileSpreadsheet,
  Package,
  ImagePlus,
  Activity,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { PortalShell, type NavItem } from "@/components/layout/PortalShell";

export const dynamic = "force-dynamic";

const navItems: NavItem[] = [
  {
    label: "Manual GRN Entry",
    href: "/staff/grn",
    icon: <ClipboardList className="h-4 w-4" />,
  },
  {
    label: "Excel GRN Import",
    href: "/staff/grn/import",
    icon: <FileSpreadsheet className="h-4 w-4" />,
  },
  {
    label: "Product Catalogue",
    href: "/staff/products",
    icon: <Package className="h-4 w-4" />,
  },
  {
    label: "Product Image Upload",
    href: "/staff/products/upload",
    icon: <ImagePlus className="h-4 w-4" />,
  },
  {
    label: "Activity History",
    href: "/staff/activity",
    icon: <Activity className="h-4 w-4" />,
  },
];

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireRole(["STAFF_GRN", "ADMIN"]);

  return (
    <PortalShell
      portalTitle="Staff 1 • GRN & Catalogue"
      role={auth.role}
      userName={auth.profile?.full_name || "GRN Staff"}
      userEmail={auth.email}
      navItems={navItems}
    >
      {children}
    </PortalShell>
  );
}
