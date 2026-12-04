import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Building2,
  Flag,
  CheckCircle2,
  Users,
  ShieldCheck,
  Home,
  UserCheck,
  History
} from "lucide-react";

function getInitialDetailTab() {
  if (typeof window === "undefined") return "units";
  const params = new URLSearchParams(window.location.search);
  return params.get("tab") === "tenants" ? "tenants" : "units";
}

export default function AdminPropertyDetail({ id }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState(getInitialDetailTab);
  const [reason, setReason] = useState("");
  const [showFlagForm, setShowFlagForm] = useState(false);

  const { data: detail, isLoading } = useQuery({
    queryKey: ["admin-property-detail", id],
    queryFn: () => adminService.getPropertyDetail(id),
    enabled: Boolean(id)
  });

  const flagMutation = useMutation({
    mutationFn: (payload) => adminService.flagProperty(id, payload),
    onSuccess: (res) => {
      toast({
        title: "Property Status Updated",
        description: `"${res.property?.name}" marked as ${res.property?.status}.`
      });
      setShowFlagForm(false);
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-property-detail", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-properties"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Update Failed", description: err.message })
  });

  if (isLoading) {
    return <p className="text-xs text-slate-500 py-8 text-center">Loading property, units &amp; tenancy details...</p>;
  }

  const prop = detail?.property;
  if (!prop) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => setLocation(adminHref("/properties"))} className="text-xs cursor-pointer rounded-lg">
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Properties
        </Button>
        <p className="text-sm text-[#DC2626]">Property not found.</p>
      </div>
    );
  }

  const units = detail.units || [];
  const assignedTenantUnits = units.filter((u) => Boolean(u.tenantSummary));
  const occ = detail.occupancy || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setLocation(adminHref("/properties"))} className="h-8 text-xs cursor-pointer rounded-lg">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Properties
          </Button>
          <div>
            <h1 className="text-xl font-bold text-[#0B2228] dark:text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#059669]" />
              {prop.name}
            </h1>
            <p className="text-xs text-slate-500">
              {prop.location} · {prop.type || "Apartment"} · Landlord:{" "}
              {detail.landlord?._id ? (
                <button
                  type="button"
                  onClick={() => setLocation(adminHref(`/users/${detail.landlord._id}`))}
                  className="font-semibold text-[#0B2228] dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  {detail.landlord.name}
                </button>
              ) : (
                detail.landlord?.name || "—"
              )}{" "}
              ({detail.landlord?.email})
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className={`text-xs uppercase self-start sm:self-auto ${
            prop.isFlagged || prop.status === "flagged"
              ? "bg-rose-50 text-[#DC2626] border-rose-200"
              : "bg-[#059669]/12 text-[#059669] border-[#059669]/30"
          }`}
        >
          {prop.isFlagged ? "Flagged" : prop.status || "Active"}
        </Badge>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Total Units</span>
            <strong className="text-lg font-extrabold text-[#0B2228] dark:text-white tabular-nums">{occ.totalUnits || 0}</strong>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Occupied Units</span>
            <strong className="text-lg font-extrabold text-[#059669] tabular-nums">{occ.occupiedUnits || 0}</strong>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Vacant Units</span>
            <strong className="text-lg font-extrabold text-amber-600 tabular-nums">{occ.vacantUnits || 0}</strong>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Tenants Registered</span>
            <strong className="text-lg font-extrabold text-[#059669] tabular-nums">{occ.tenantCount || 0}</strong>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Occupancy Rate</span>
            <strong className="text-lg font-extrabold text-[#0B2228] dark:text-white tabular-nums">{occ.occupancyRate || 0}%</strong>
          </CardContent>
        </Card>
      </div>

      {/* Unified Property Sub-Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-1.5 overflow-x-auto shadow-xs">
        <nav className="flex items-center gap-1 min-w-max">
          {[
            { id: "units", label: `Units & Assignments (${units.length})`, icon: Home },
            { id: "tenants", label: `Assigned Tenants · ODPP (${occ.tenantCount || 0})`, icon: Users },
            { id: "moderation", label: "Moderation & Trust", icon: Flag }
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#0B2228] text-white shadow-2xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? "text-emerald-400" : "text-slate-400"}`} />
                {t.label}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === "units" && (
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white">
              Configured Units &amp; Tenancy Mapping ({units.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Unit rent schedules and live occupancy state. Personal tenant PII remains masked per ODPP regulations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {units.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No units configured for this property yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {units.map((u) => (
                  <div
                    key={u._id}
                    className="border border-slate-200/85 dark:border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-2 hover:border-[#059669]/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#0B2228] dark:text-white">Unit {u.unitNumber}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {u.type || "Unit"} · <strong className="text-slate-700 dark:text-slate-200">KES {Number(u.rentAmount || 0).toLocaleString()}</strong>/mo
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] capitalize ${
                          u.status === "occupied"
                            ? "bg-[#059669]/12 text-[#059669] border-[#059669]/30"
                            : u.status === "maintenance"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {u.status}
                      </Badge>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                      {u.tenantSummary ? (
                        <>
                          <span className="font-mono font-semibold text-[#059669]">{u.tenantSummary.occupancyId}</span>
                          <span className="capitalize">
                            {u.tenantSummary.status} · {u.tenantSummary.moveInDate ? new Date(u.tenantSummary.moveInDate).toLocaleDateString("en-KE") : "—"}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-400">No assigned tenant</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "tenants" && (
        <div className="space-y-4">
          <Card className="border-[#059669]/30 bg-emerald-50/60 dark:bg-emerald-950/20 shadow-xs rounded-xl">
            <CardContent className="p-3 flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
              <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
              <span>
                <strong>ODPP Compliant Tenancy Ledger:</strong> Tenant identities are pseudonymized to ODPP reference tokens. Active tenancies: <strong>{occ.activeTenantsCount ?? assignedTenantUnits.length}</strong> · Past/vacated: <strong>{occ.pastTenantsCount || 0}</strong>.
              </span>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Total Tenancies</span>
                  <strong className="text-xl font-extrabold text-[#0B2228] dark:text-white tabular-nums">{occ.tenantCount || 0}</strong>
                </div>
                <Users className="w-5 h-5 text-[#059669]" />
              </CardContent>
            </Card>
            <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Active Leases</span>
                  <strong className="text-xl font-extrabold text-[#059669] tabular-nums">{occ.activeTenantsCount ?? 0}</strong>
                </div>
                <UserCheck className="w-5 h-5 text-[#059669]" />
              </CardContent>
            </Card>
            <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Past / Vacated</span>
                  <strong className="text-xl font-extrabold text-amber-600 tabular-nums">{occ.pastTenantsCount ?? 0}</strong>
                </div>
                <History className="w-5 h-5 text-amber-600" />
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white">
                Unit-Level Tenant Assignments ({assignedTenantUnits.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {assignedTenantUnits.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No tenants currently mapped to units in this property.</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[10.5px] uppercase text-slate-500">
                      <th className="text-left py-2.5">ODPP Token</th>
                      <th className="text-left py-2.5">Unit</th>
                      <th className="text-right py-2.5">Monthly Rent</th>
                      <th className="text-left py-2.5 pl-4">Lease Status</th>
                      <th className="text-right py-2.5">Move-In Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {assignedTenantUnits.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 font-mono font-bold text-[#059669]">{u.tenantSummary.occupancyId}</td>
                        <td className="py-2.5 font-semibold text-[#0B2228] dark:text-white">
                          Unit {u.unitNumber} <span className="text-slate-400 font-normal">({u.type || "Standard"})</span>
                        </td>
                        <td className="py-2.5 text-right font-bold tabular-nums">
                          KES {Number(u.rentAmount || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 pl-4">
                          <Badge
                            variant="outline"
                            className={`text-[10px] capitalize ${
                              u.tenantSummary.status === "active"
                                ? "bg-[#059669]/12 text-[#059669] border-[#059669]/30"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {u.tenantSummary.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right text-slate-500 tabular-nums">
                          {u.tenantSummary.moveInDate ? new Date(u.tenantSummary.moveInDate).toLocaleDateString("en-KE") : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "moderation" && (
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white">Property Moderation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {prop.flagReason && (
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 text-rose-800">
                <strong>Flag Reason:</strong> {prop.flagReason}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {prop.isFlagged || prop.status === "flagged" ? (
                <Button
                  size="sm"
                  disabled={flagMutation.isPending}
                  onClick={() => flagMutation.mutate({ status: "active", isFlagged: false, reason: "Flag cleared on Property Detail page" })}
                  className="bg-[#059669] hover:bg-[#047857] text-white text-xs cursor-pointer rounded-lg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Restore Active
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowFlagForm(true)}
                  className="text-[#DC2626] border-rose-200 hover:bg-rose-50 text-xs cursor-pointer rounded-lg"
                >
                  <Flag className="w-3.5 h-3.5 mr-1.5" /> Flag Property
                </Button>
              )}
            </div>

            {showFlagForm && (
              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 dark:bg-slate-800/60 space-y-2.5 max-w-lg">
                <Label className="text-xs font-semibold">Moderation Reason</Label>
                <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain why this property is being flagged..." />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={flagMutation.isPending || !reason.trim()}
                    onClick={() => flagMutation.mutate({ status: "flagged", isFlagged: true, reason: reason.trim() })}
                    className="bg-[#DC2626] hover:bg-red-700 text-white text-xs cursor-pointer rounded-lg"
                  >
                    Confirm Flag
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setShowFlagForm(false); setReason(""); }} className="text-xs cursor-pointer rounded-lg">
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
