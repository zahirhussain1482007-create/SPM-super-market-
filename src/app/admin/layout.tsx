import React from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  ClipboardCheck,
  Package,
  Boxes,
  Users,
  BarChart3,
  Settings,
  ClipboardList,
  FileSpreadsheet,
  ImagePlus,
  ListChecks,
  PackageCheck,
  Truck,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { PortalShell, type NavItem } from "@/components/layout/PortalShell";

export const dynamic = "force-dynamic";

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    label: "Orders Management",
    href: "/admin/orders",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    label: "GRN Approval",
    href: "/admin/grn",
    icon: <ClipboardCheck className="h-4 w-4" />,
  },
  {
    label: "Catalogue & Images",
    href: "/admin/products",
    icon: <Package className="h-4 w-4" />,
  },
  {
    label: "Inventory Overview",
    href: "/admin/inventory",
    icon: <Boxes className="h-4 w-4" />,
  },
  {
    label: "Staff & Suppliers",
    href: "/admin/staff",
    icon: <Users className="h-4 w-4" />,
  },
  {
    label: "Reports & Logs",
    href: "/admin/reports",
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    label: "Settings & GoFrugal",
    href: "/admin/settings",
    icon: <Settings className="h-4 w-4" />,
  },
  {
    label: "Staff 1: Manual GRN",
    href: "/staff/grn",
    icon: <ClipboardList className="h-4 w-4" />,
  },
  {
    label: "Staff 1: Excel GRN Import",
    href: "/staff/grn/import",
    icon: <FileSpreadsheet className="h-4 w-4" />,
  },
  {
    label: "Staff 1: Manage Products",
    href: "/staff/products",
    icon: <Package className="h-4 w-4" />,
  },
  {
    label: "Staff 1: Upload Images",
    href: "/staff/products/upload",
    icon: <ImagePlus className="h-4 w-4" />,
  },
  {
    label: "Staff 2: Fulfilment Orders",
    href: "/fulfilment/orders",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    label: "Staff 2: Picking Queue",
    href: "/fulfilment/picking",
    icon: <ListChecks className="h-4 w-4" />,
  },
  {
    label: "Staff 2: Packing & Print",
    href: "/fulfilment/packing",
    icon: <PackageCheck className="h-4 w-4" />,
  },
  {
    label: "Staff 2: Dispatch",
    href: "/fulfilment/dispatch",
    icon: <Truck className="h-4 w-4" />,
  },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireRole(["ADMIN"]);

  return (
    <PortalShell
      portalTitle="Admin Portal"
      role={auth.role}
      userName={auth.profile?.full_name || "Administrator"}
      userEmail={auth.email}
      navItems={navItems}
    >
      {children}
    </PortalShell>
  );
}
