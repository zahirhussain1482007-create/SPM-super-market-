import React from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { MobileProfileView } from "@/components/shop/MobileProfileView";

export default async function ShopProfilePage() {
  const auth = await requireRole([
    "CUSTOMER",
    "ADMIN",
    "STAFF_GRN",
    "STAFF_FULFILMENT",
  ]);

  return (
    <>
      <MobileProfileView
        fullName={auth.profile?.full_name || "Customer"}
        email={auth.email}
        phone={auth.profile?.phone || null}
        role={auth.role}
      />

      {/* Desktop Profile View (Preserved) */}
      <div className="hidden md:block max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-[#17251D]">My Profile</h1>

        <Card>
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <span className="text-slate-500 block text-xs">Full Name</span>
              <span className="font-semibold">
                {auth.profile?.full_name || "Customer"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs">Email</span>
              <span className="font-semibold">{auth.email}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs">Role</span>
              <span className="font-semibold">{auth.role}</span>
            </div>
            <div className="pt-3 flex items-center gap-3">
              <Link
                href="/shop/orders"
                className="text-sm font-semibold text-[#16A34A] hover:underline"
              >
                View Order History →
              </Link>
              <LogoutButton />
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
