import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../../services/adminService";
import { adminHref } from "../../utils/msimamiziMode";
import DataTable from "../DataTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Eye, RefreshCw, ArrowLeft } from "lucide-react";
import { formatKES, formatDate, statusBadgeClass } from "./formatters";

export default function TenantsTab({ userId, globalSearch = "", selectedTenantId = null }) {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [propertyId, setPropertyId] = useState("all");
  const [tenantStatus, setTenantStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [page, setPage] = useState(1);

  const effectiveSearch = search || globalSearch;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-user-tenants", userId, effectiveSearch, propertyId, tenantStatus, paymentStatus, selectedTenantId ? "all" : page],
    queryFn: () =>
      adminService.getUserTenants(userId, {
        search: selectedTenantId ? "" : effectiveSearch,
        propertyId: selectedTenantId ? "all" : propertyId,
        tenantStatus: selectedTenantId ? "all" : tenantStatus,
        paymentStatus: selectedTenantId ? "all" : paymentStatus,
        page: selectedTenantId ? 1 : page,
        limit: selectedTenantId ? 100 : 15
      }),
    enabled: Boolean(userId)
  });

  if (isError) {
    return (
      <Card className="p-6 text-center space-y-3 bg-white border-[#E1E7EF]">
        <p className="text-xs text-[#DC4545]">Failed to load landlord tenant directory.</p>
        <Button size="sm" variant="outline" onClick={() => refetch()} className="text-xs cursor-pointer">
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
        </Button>
      </Card>
    );
  }

  // Dedicated Full-Page Tenant Details View (only rendered after clicking Eye icon)
  if (selectedTenantId) {
    const selectedTenant = (data?.items || []).find((t) => String(t._id) === String(selectedTenantId));

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLocation(adminHref(`/users/${userId}/tenants`))}
            className="h-8 text-xs border-[#E1E7EF] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Tenants List
          </Button>
        </div>

        {isLoading ? (
          <Card className="p-8 text-center text-xs text-[#738197] bg-white border-[#E1E7EF]">
            Loading tenant profile...
          </Card>
        ) : !selectedTenant ? (
          <Card className="p-8 text-center space-y-3 bg-white border-[#E1E7EF]">
            <p className="text-xs text-[#DC4545]">Tenant record not found under this landlord.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E1E7EF] dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-bold text-[#152238] dark:text-white">{selectedTenant.name}</h2>
                  <p className="text-xs text-[#738197]">
                    {selectedTenant.propertyName} · Unit {selectedTenant.unitNumber}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-[10.5px] capitalize ${statusBadgeClass(selectedTenant.status)}`}>
                    {selectedTenant.status}
                  </Badge>
                  <Badge variant="outline" className={`text-[10.5px] capitalize ${statusBadgeClass(selectedTenant.paymentStatus)}`}>
                    {String(selectedTenant.paymentStatus || "").replace(/_/g, " ")}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 text-xs">
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Email</span>
                  <strong className="text-[#152238] dark:text-white break-all">{selectedTenant.email || "—"}</strong>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Phone</span>
                  <strong className="text-[#152238] dark:text-white">{selectedTenant.phone || "—"}</strong>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Monthly Rent</span>
                  <strong className="text-[#152238] dark:text-white">{formatKES(selectedTenant.monthlyRent)}</strong>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Deposit Held</span>
                  <strong className="text-[#152238] dark:text-white">{formatKES(selectedTenant.deposit)}</strong>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Lease Start</span>
                  <strong className="text-[#152238] dark:text-white">{formatDate(selectedTenant.leaseStart)}</strong>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Lease End</span>
                  <strong className="text-[#152238] dark:text-white">{formatDate(selectedTenant.leaseEnd)}</strong>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Total Paid</span>
                  <strong className="text-[#16A36A]">{formatKES(selectedTenant.totalPaid)}</strong>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F6FA] dark:bg-slate-800/60">
                  <span className="text-[#738197] block text-[10.5px]">Outstanding Balance</span>
                  <strong className={selectedTenant.outstandingBalance > 0 ? "text-[#DC4545]" : "text-[#152238] dark:text-white"}>
                    {formatKES(selectedTenant.outstandingBalance)}
                  </strong>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">
                    Recent Payments ({selectedTenant.recentPayments?.length || 0})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  {(selectedTenant.recentPayments || []).length === 0 ? (
                    <p className="text-[#738197] py-4">No payment records found for this tenant.</p>
                  ) : (
                    selectedTenant.recentPayments.map((p) => (
                      <div key={p._id} className="p-2.5 rounded-lg border border-[#E1E7EF] flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-[#152238] dark:text-white">{p.invoiceNumber || p.reference || p.type}</p>
                          <p className="text-[10.5px] text-[#738197]">{p.method} · {formatDate(p.date || p.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          <strong>{formatKES(p.amount)}</strong>
                          <Badge variant="outline" className={`block text-[9.5px] uppercase mt-0.5 ${statusBadgeClass(p.status)}`}>{p.status}</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">
                    Related Support / Complaints ({selectedTenant.relatedComplaintsCount || 0})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  {(selectedTenant.relatedComplaints || []).length === 0 ? (
                    <p className="text-[#738197] py-4">No related complaints or support tickets.</p>
                  ) : (
                    selectedTenant.relatedComplaints.map((c) => (
                      <div key={c._id} className="p-2.5 rounded-lg border border-[#E1E7EF] flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-[#152238] dark:text-white">{c.subject}</p>
                          <p className="text-[10.5px] text-[#738197]">{c.ticketNumber} · {formatDate(c.createdAt)}</p>
                        </div>
                        <Badge variant="outline" className={`text-[10px] capitalize ${statusBadgeClass(c.status)}`}>{c.status}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    );
  }

  const stats = data?.stats || {};
  const statCards = [
    { label: "Total Registered Tenants", value: stats.totalTenants || 0 },
    { label: "Active Tenants", value: stats.activeTenants || 0, accent: "text-[#16A36A]" },
    { label: "Former Tenants", value: stats.formerTenants || 0, accent: "text-[#738197]" },
    { label: "Outstanding Rent", value: stats.tenantsWithOutstanding || 0, accent: stats.tenantsWithOutstanding > 0 ? "text-[#E9A23B]" : "" },
    { label: "Overdue Rent", value: stats.tenantsWithOverdue || 0, accent: stats.tenantsWithOverdue > 0 ? "text-[#DC4545]" : "" },
    { label: "Leases Expiring (30d)", value: stats.leasesExpiringSoon || 0, accent: stats.leasesExpiringSoon > 0 ? "text-[#E9A23B]" : "" }
  ];

  // Minimal horizontal summary columns; full tenant details stay hidden until Eye Action is clicked
  const columns = [
    {
      key: "name",
      label: "Tenant",
      render: (r) => <p className="font-bold text-[#152238] dark:text-white">{r.name}</p>
    },
    {
      key: "propertyName",
      label: "Property / Unit",
      render: (r) => (
        <span className="text-xs text-[#152238] dark:text-slate-200">
          <strong>{r.propertyName}</strong> · Unit {r.unitNumber}
        </span>
      )
    },
    {
      key: "paymentStatus",
      label: "Payment Status",
      render: (r) => (
        <Badge variant="outline" className={`text-[10px] capitalize ${statusBadgeClass(r.paymentStatus)}`}>
          {String(r.paymentStatus || "").replace(/_/g, " ")}
        </Badge>
      )
    },
    {
      key: "status",
      label: "Tenant Status",
      render: (r) => (
        <Badge variant="outline" className={`text-[10px] capitalize ${statusBadgeClass(r.status)}`}>
          {r.status}
        </Badge>
      )
    },
    {
      key: "actions",
      label: "Action",
      align: "right",
      render: (r) => (
        <Button
          size="icon"
          variant="outline"
          onClick={() => setLocation(adminHref(`/users/${userId}/tenants/${r._id}`))}
          title="View Full Tenant Details"
          aria-label={`View ${r.name}`}
          className="h-8 w-8 p-0 cursor-pointer rounded-lg text-[#0d2240] dark:text-[#00d4c8] hover:bg-[#00a99d]/10 hover:text-[#00a99d]"
        >
          <Eye className="w-4 h-4" />
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((s) => (
          <Card key={s.label} className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-3.5">
            <span className="text-[11px] text-[#738197] block">{s.label}</span>
            <strong className={`text-lg font-bold ${s.accent || "text-[#152238] dark:text-white"}`}>{s.value}</strong>
          </Card>
        ))}
      </div>

      <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-52">
            <Search className="w-3.5 h-3.5 text-[#738197] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search tenant or unit..."
              className="h-8.5 pl-8 text-xs border-[#E1E7EF]"
            />
          </div>
          <select value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setPage(1); }} className="h-8.5 px-2.5 rounded-md border border-[#E1E7EF] bg-white text-xs">
            <option value="all">All Properties</option>
            {(data?.properties || []).map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
          <select value={tenantStatus} onChange={(e) => { setTenantStatus(e.target.value); setPage(1); }} className="h-8.5 px-2.5 rounded-md border border-[#E1E7EF] bg-white text-xs">
            <option value="all">All Tenant Statuses</option>
            <option value="active">Active</option>
            <option value="past">Former / Past</option>
          </select>
          <select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} className="h-8.5 px-2.5 rounded-md border border-[#E1E7EF] bg-white text-xs">
            <option value="all">All Payment Statuses</option>
            <option value="up_to_date">Up to Date</option>
            <option value="outstanding">Outstanding</option>
            <option value="overdue">Overdue</option>
            <option value="no_payments">No Payments Yet</option>
          </select>
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        emptyMessage="No tenants match your filters."
        pagination={data?.pagination}
        onPageChange={setPage}
      />
    </div>
  );
}
