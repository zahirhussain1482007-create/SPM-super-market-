import React from "react";
import {
  ShoppingBag,
  ListChecks,
  PackageCheck,
  Truck,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { PortalShell, type NavItem } from "@/components/layout/PortalShell";

export const dynamic = "force-dynamic";

const navItems: NavItem[] = [
  {
    label: "Incoming Orders",
    href: "/fulfilment/orders",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  {
    label: "Picking Queue",
    href: "/fulfilment/picking",
    icon: <ListChecks className="h-4 w-4" />,
  },
  {
    label: "Packing & Printing",
    href: "/fulfilment/packing",
    icon: <PackageCheck className="h-4 w-4" />,
  },
  {
    label: "Dispatch & Delivery",
    href: "/fulfilment/dispatch",
    icon: <Truck className="h-4 w-4" />,
  },
];

export default async function FulfilmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireRole(["STAFF_FULFILMENT", "ADMIN"]);

  return (
    <PortalShell
      portalTitle="Staff 2 • Order Fulfilment"
      role={auth.role}
      userName={auth.profile?.full_name || "Fulfilment Staff"}
      userEmail={auth.email}
      navItems={navItems}
    >
      {children}
    </PortalShell>
  );
}
