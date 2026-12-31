import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import PageHeader from "../components/ui/PageHeader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Users, UserCheck, History, Building2, ShieldCheck, Eye } from "lucide-react";

export default function AdminTenants() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [propertyId, setPropertyId] = useState("all");
  const [landlordId, setLandlordId] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-tenants", search, propertyId, landlordId, page],
    queryFn: () => adminService.getTenants({ search, propertyId, landlordId, page, limit: 15 })
  });

  const summary = data?.summary || {};
  const registeredProperties = data?.filters?.properties || [];
  const registeredLandlords = data?.filters?.landlords || [];

  const columns = [
    {
      key: "propertyName",
      label: "Registered Property",
      render: (r) => (
        <div>
          <p className="font-bold text-[#101828]">{r.propertyName}</p>
          <p className="text-[11px] text-[#667085]">{r.location} · {r.type}</p>
        </div>
      )
    },
    {
      key: "landlord",
      label: "Subscriber / Landlord",
      render: (r) =>
        r.landlord?._id ? (
          <button
            type="button"
            onClick={() => setLocation(adminHref(`/users/${r.landlord._id}`))}
            className="text-left group cursor-pointer"
          >
            <p className="font-semibold text-[#168F83] group-hover:underline">
              {r.landlord?.companyName || r.landlord?.name || "—"}
            </p>
            <p className="text-[11px] text-[#667085]">{r.landlord?.email}</p>
          </button>
        ) : (
          <div>
            <p className="font-semibold text-[#344054]">{r.landlord?.companyName || r.landlord?.name || "—"}</p>
            <p className="text-[11px] text-[#667085]">{r.landlord?.email}</p>
          </div>
        )
    },
    {
      key: "units",
      label: "Units Configured",
      render: (r) => (
        <span className="font-medium">
          {r.occupiedUnits} / {r.totalUnits} occupied ({r.occupancyRate}%)
        </span>
      )
    },
    {
      key: "registeredTenantsCount",
      label: "Registered Tenants",
      render: (r) => (
        <span className="font-extrabold text-[#168F83] text-sm tabular-nums">
          {r.registeredTenantsCount}
        </span>
      )
    },
    {
      key: "breakdown",
      label: "Active vs Past",
      render: (r) => (
        <span className="text-[#667085] text-xs">
          {r.activeTenantsCount} active · {r.pastTenantsCount} past
        </span>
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
          onClick={() => setLocation(adminHref(`/properties/${r._id}`))}
          title="View Property Summary"
          aria-label={`View ${r.propertyName}`}
          className="h-8 w-8 p-0 cursor-pointer rounded-xl border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83]"
        >
          <Eye className="w-4 h-4" />
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Customer Operations"
        title="Registered Tenant Counts (ODPP Compliant)"
        description="View aggregated tenant registration counts per registered property & subscriber in compliance with ODPA/ODPP data protection regulations."
      />

      {/* ODPA/ODPP Privacy Notice Banner */}
      <Card className="border-[#168F83]/25 bg-[#E7F7F4]/60 shadow-2xs rounded-2xl">
        <CardContent className="p-3 flex items-center gap-2.5 text-xs text-[#344054]">
          <ShieldCheck className="w-4 h-4 text-[#168F83] shrink-0" />
          <span>
            <strong>ODPP Data Privacy Active:</strong> Personal tenant names, phone numbers, emails, and ID numbers are strictly hidden from Super Admin views. Only aggregated counts per property are displayed.
          </span>
        </CardContent>
      </Card>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Total Registered Tenants" value={summary.totalRegisteredTenants || 0} icon={Users} accent="teal" />
        <StatCard title="Active Tenancies" value={summary.activeTenancies || 0} icon={UserCheck} accent="slate" />
        <StatCard title="Past / Vacated" value={summary.pastTenancies || 0} icon={History} accent="amber" />
        <StatCard title="Registered Properties" value={summary.propertiesCovered || 0} icon={Building2} accent="teal" />
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white p-3.5 rounded-2xl border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Filter by property or landlord..."
            className="pl-8 h-8.5 text-xs rounded-xl border-[#EAECF0] bg-[#F5F7F9] focus-visible:bg-white focus-visible:border-[#168F83]"
          />
        </div>
        <select value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setPage(1); }} className="h-8.5 rounded-xl border border-[#EAECF0] px-2.5 text-xs bg-white text-[#344054]">
          <option value="all">All Registered Properties</option>
          {registeredProperties.map((p) => (
            <option key={p._id} value={p._id}>{p.name} ({p.tenantCount} tenants)</option>
          ))}
        </select>
        <select value={landlordId} onChange={(e) => { setLandlordId(e.target.value); setPage(1); }} className="h-8.5 rounded-xl border border-[#EAECF0] px-2.5 text-xs bg-white text-[#344054]">
          <option value="all">All Landlords</option>
          {registeredLandlords.map((l) => (
            <option key={l._id} value={l._id}>{l.companyName || l.name} ({l.email})</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        pagination={data?.pagination}
        onPageChange={setPage}
        emptyMessage="No registered properties found for tenant count tracking."
      />
    </div>
  );
}
