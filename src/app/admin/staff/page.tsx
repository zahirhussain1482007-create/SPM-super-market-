"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, Building2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { AppRole, Profile, Supplier } from "@/types/database";

interface StaffRow {
  role: AppRole;
  profile: Profile;
}

export default function AdminStaffAndSuppliersPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [staffForm, setStaffForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    role: "STAFF_GRN" as "ADMIN" | "STAFF_GRN" | "STAFF_FULFILMENT",
  });

  const [supForm, setSupForm] = useState({
    name: "",
    code: "",
    contact_person: "",
    phone: "",
    email: "",
    gstin: "",
  });

  async function loadAll() {
    const [sRes, supRes] = await Promise.all([
      fetch("/api/admin/staff"),
      fetch("/api/suppliers"),
    ]);
    const [sData, supData] = await Promise.all([sRes.json(), supRes.json()]);
    setStaff(sData.staff || []);
    setSuppliers(supData.suppliers || []);
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadAll());
  }, []);

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(staffForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg({ type: "error", text: data.error || "Failed to create staff" });
      return;
    }
    setMsg({
      type: "success",
      text: `Staff account ${staffForm.email} (${staffForm.role}) created.`,
    });
    setStaffForm({
      full_name: "",
      email: "",
      phone: "",
      password: "",
      role: "STAFF_GRN",
    });
    loadAll();
  }

  async function toggleStaffActive(userId: string, currentActive: boolean) {
    await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, is_active: !currentActive }),
    });
    loadAll();
  }

  async function createSupplier(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(supForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg({ type: "error", text: data.error || "Failed to create supplier" });
      return;
    }
    setMsg({ type: "success", text: `Supplier "${supForm.name}" added.` });
    setSupForm({
      name: "",
      code: "",
      contact_person: "",
      phone: "",
      email: "",
      gstin: "",
    });
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17251D]">
          Staff &amp; Supplier Management
        </h1>
        <p className="text-sm text-slate-500">
          Provision Admin, Staff 1 (GRN), and Staff 2 (Fulfilment) accounts, and
          manage supermarket suppliers.
        </p>
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
            msg.type === "success"
              ? "border-emerald-200 bg-[#F0FDF4] text-[#166534]"
              : "border-red-200 bg-red-50 text-[#DC2626]"
          }`}
        >
          {msg.type === "success" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Staff */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#16A34A]" />
              <span>Create Staff Account</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createStaff} className="space-y-3">
              <Input
                required
                placeholder="Full Name"
                value={staffForm.full_name}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, full_name: e.target.value })
                }
              />
              <Input
                type="email"
                required
                placeholder="staff@spmsupermarket.in"
                value={staffForm.email}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, email: e.target.value })
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Phone"
                  value={staffForm.phone}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, phone: e.target.value })
                  }
                />
                <select
                  value={staffForm.role}
                  onChange={(e) =>
                    setStaffForm({
                      ...staffForm,
                      role: e.target.value as
                        | "ADMIN"
                        | "STAFF_GRN"
                        | "STAFF_FULFILMENT",
                    })
                  }
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="STAFF_GRN">Staff 1 — GRN &amp; Product</option>
                  <option value="STAFF_FULFILMENT">
                    Staff 2 — Fulfilment
                  </option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <Input
                type="password"
                required
                minLength={6}
                placeholder="Temporary Password (min 6 chars)"
                value={staffForm.password}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, password: e.target.value })
                }
              />
              <Button type="submit" className="w-full">
                Create Staff Account
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Add Supplier */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#16A34A]" />
              <span>Add Supplier</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createSupplier} className="space-y-3">
              <Input
                required
                placeholder="Supplier Business Name"
                value={supForm.name}
                onChange={(e) =>
                  setSupForm({ ...supForm, name: e.target.value })
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Supplier Code (e.g. SUP-03)"
                  value={supForm.code}
                  onChange={(e) =>
                    setSupForm({ ...supForm, code: e.target.value })
                  }
                />
                <Input
                  placeholder="GSTIN"
                  value={supForm.gstin}
                  onChange={(e) =>
                    setSupForm({ ...supForm, gstin: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Contact Person"
                  value={supForm.contact_person}
                  onChange={(e) =>
                    setSupForm({ ...supForm, contact_person: e.target.value })
                  }
                />
                <Input
                  placeholder="Phone"
                  value={supForm.phone}
                  onChange={(e) =>
                    setSupForm({ ...supForm, phone: e.target.value })
                  }
                />
              </div>
              <Input
                type="email"
                placeholder="Supplier Email"
                value={supForm.email}
                onChange={(e) =>
                  setSupForm({ ...supForm, email: e.target.value })
                }
              />
              <Button type="submit" variant="secondary" className="w-full">
                Add Supplier
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Staff List */}
      <Card>
        <CardHeader>
          <CardTitle>Active Staff Accounts ({staff.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((s) => (
                  <tr key={s.profile?.id}>
                    <td className="py-2.5 pr-4 font-medium">
                      {s.profile?.full_name}
                    </td>
                    <td className="py-2.5 pr-4">{s.profile?.email}</td>
                    <td className="py-2.5 pr-4">
                      <Badge>{s.role}</Badge>
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge
                        variant={s.profile?.is_active ? "success" : "danger"}
                      >
                        {s.profile?.is_active ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="py-2.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          toggleStaffActive(
                            s.profile.id,
                            Boolean(s.profile.is_active)
                          )
                        }
                      >
                        {s.profile?.is_active ? "Deactivate" : "Activate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Suppliers List */}
      <Card>
        <CardHeader>
          <CardTitle>Suppliers ({suppliers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Contact</th>
                  <th className="py-2">GSTIN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suppliers.map((sup) => (
                  <tr key={sup.id}>
                    <td className="py-2.5 pr-4 font-medium">{sup.name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">
                      {sup.code || "—"}
                    </td>
                    <td className="py-2.5 pr-4">
                      {sup.contact_person || "—"} • {sup.phone || "—"}
                    </td>
                    <td className="py-2.5 font-mono text-xs">
                      {sup.gstin || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
