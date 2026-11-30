import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Search,
  Eye,
  Building2,
  Users,
  UserCheck,
  History,
  ShieldCheck,
  Home
} from "lucide-react";

function getInitialTab() {
  if (typeof window === "undefined") return "directory";
  const params = new URLSearchParams(window.location.search);
  return params.get("tab") === "tenants" ? "tenants" : "directory";
}

export default function AdminProperties() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState(getInitialTab);

  // Properties Directory state
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [landlordId, setLandlordId] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  // Consolidated Tenants (ODPP) state
  const [tenantSearch, setTenantSearch] = useState("");
  const [tenantPropId, setTenantPropId] = useState("all");
  const [tenantLandlordId, setTenantLandlordId] = useState("all");
  const [tenantPage, setTenantPage] = useState(1);

  useEffect(() => {
    const syncFromUrl = () => {
      const next = getInitialTab();
      setActiveTab(next);
    };
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-properties", search, locationFilter, landlordId, type, status, page],
    queryFn: () => adminService.getProperties({ search, location: locationFilter, landlordId, type, status, page, limit: 15 })
  });

  const { data: tenantsData, isLoading: tenantsLoading } = useQuery({
    queryKey: ["admin-tenants", tenantSearch, tenantPropId, tenantLandlordId, tenantPage],
    queryFn: () => adminService.getTenants({ search: tenantSearch, propertyId: tenantPropId, landlordId: tenantLandlordId, page: tenantPage, limit: 15 }),
    enabled: activeTab === "tenants"
  });

  const tenantSummary = tenantsData?.summary || {};
  const registeredProperties = tenantsData?.filters?.properties || [];
  const registeredLandlords = tenantsData?.filters?.landlords || [];

  const propertyColumns = [
    {
      key: "name",
      label: "Property",
      render: (p) => (
        <div>
          <p className="font-bold text-[#0B2228] dark:text-white">{p.name}</p>
          <p className="text-[11px] text-slate-500">{p.location} · {p.type || "Apartment"}</p>
        </div>
      )
    },
    {
      key: "landlord",
      label: "Subscriber / Landlord",
      render: (p) =>
        p.landlord?._id ? (
          <button
            type="button"
            onClick={() => setLocation(adminHref(`/users/${p.landlord._id}`))}
            className="text-left group cursor-pointer"
          >
            <p className="font-semibold text-[#0B2228] dark:text-emerald-300 group-hover:underline">
              {p.landlord?.name || "—"}
            </p>
            <p className="text-[11px] text-slate-500">{p.landlord?.email}</p>
          </button>
        ) : (
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{p.landlord?.name || "—"}</p>
            <p className="text-[11px] text-slate-500">{p.landlord?.email}</p>
          </div>
        )
    },
    {
      key: "occupancy",
      label: "Units & Assigned Tenants",
      render: (p) => (
        <div>
          <p className="font-semibold tabular-nums text-[#0B2228] dark:text-slate-100">
            {p.unitStats?.occupiedUnits || 0} / {p.unitStats?.totalUnits || 0} occupied ({p.unitStats?.occupancyRate || 0}%)
          </p>
          <p className="text-[10.5px] text-slate-500 tabular-nums">
            {p.unitStats?.tenantCount || 0} tenant(s) registered · KES {Number(p.unitStats?.revenueGenerated || 0).toLocaleString()}
          </p>
          <div className="w-28 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1 overflow-hidden">
            <div className="h-full bg-[#059669]" style={{ width: `${p.unitStats?.occupancyRate || 0}%` }} />
          </div>
        </div>
      )
    },
    {
      key: "status",
      label: "Status",
      render: (p) => (
        <Badge
          variant="outline"
          className={`text-[10px] capitalize ${p.isFlagged || p.status === "flagged"
              ? "bg-rose-50 text-[#DC2626] border-rose-200"
              : p.status === "inactive"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-[#059669]/12 text-[#059669] border-[#059669]/30"
            }`}
        >
          {p.isFlagged ? "flagged" : p.status}
        </Badge>
      )
    },
    {
      key: "createdAt",
      label: "Registered",
      render: (p) => <span className="text-slate-500 tabular-nums">{p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-KE") : "—"}</span>
    },
    {
      key: "actions",
      label: "Action",
      align: "right",
      render: (p) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setLocation(adminHref(`/properties/${p._id}`))}
          title="Manage Property, Units & Tenants"
          aria-label={`View ${p.name}`}
          className="h-8 px-2.5 text-xs cursor-pointer rounded-lg text-[#0B2228] dark:text-emerald-300 border-slate-200 hover:bg-[#059669]/10 hover:text-[#059669] hover:border-[#059669]/40"
        >
          <Eye className="w-3.5 h-3.5 mr-1" /> Manage
        </Button>
      )
    }
  ];

  const tenantColumns = [
    {
      key: "propertyName",
      label: "Registered Property",
      render: (r) => (
        <div>
          <p className="font-bold text-[#0B2228] dark:text-white">{r.propertyName}</p>
          <p className="text-[11px] text-slate-500">{r.location} · {r.type}</p>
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
            <p className="font-semibold text-[#0B2228] dark:text-emerald-300 group-hover:underline">
              {r.landlord?.companyName || r.landlord?.name || "—"}
            </p>
            <p className="text-[11px] text-slate-500">{r.landlord?.email}</p>
          </button>
        ) : (
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{r.landlord?.companyName || r.landlord?.name || "—"}</p>
            <p className="text-[11px] text-slate-500">{r.landlord?.email}</p>
          </div>
        )
    },
    {
      key: "units",
      label: "Units Occupancy",
      render: (r) => (
        <span className="font-medium tabular-nums">
          {r.occupiedUnits} / {r.totalUnits} occupied ({r.occupancyRate}%)
        </span>
      )
    },
    {
      key: "registeredTenantsCount",
      label: "Registered Tenants",
      render: (r) => (
        <span className="font-extrabold text-[#059669] text-sm tabular-nums">
          {r.registeredTenantsCount}
        </span>
      )
    },
    {
      key: "breakdown",
      label: "Active vs Past",
      render: (r) => (
        <span className="text-slate-600 dark:text-slate-300 text-xs tabular-nums">
          <strong className="text-[#059669]">{r.activeTenantsCount}</strong> active · {r.pastTenantsCount} past
        </span>
      )
    },
    {
      key: "actions",
      label: "Action",
      align: "right",
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setLocation(adminHref(`/properties/${r._id}?tab=tenants`))}
          title="View Property & Assigned Tenants"
          aria-label={`View ${r.propertyName}`}
          className="h-8 px-2.5 text-xs cursor-pointer rounded-lg text-[#0B2228] dark:text-emerald-300 border-slate-200 hover:bg-[#059669]/10 hover:text-[#059669] hover:border-[#059669]/40"
        >
          <Eye className="w-3.5 h-3.5 mr-1" /> Units &amp; Tenants
        </Button>
      )
    }
  ];

  const filters = data?.filters || {};
  const propertiesTotal = data?.pagination?.total || 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2228] dark:text-white tracking-tight">
            Properties, Units &amp; Tenants
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Unified portfolio workspace to manage registered properties, unit configurations, occupancy rates, and ODPP-compliant tenant counts.
          </p>
        </div>
      </div>

      {/* Unified Pill Sub-Navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-1.5 overflow-x-auto shadow-xs">
        <nav className="flex items-center gap-1 min-w-max">
          {[
            { id: "directory", label: `Portfolio Directory (${propertiesTotal})`, icon: Building2 },
            { id: "tenants", label: "Tenants & Occupancy (ODPP)", icon: Users }
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${active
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

      {activeTab === "directory" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/85 dark:border-slate-800 shadow-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search property or location..."
                className="pl-8 h-8.5 text-xs rounded-lg"
              />
            </div>
            <select value={locationFilter} onChange={(e) => { setLocationFilter(e.target.value); setPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Locations</option>
              {(filters.locations || []).map((loc) => <option key={loc} value={loc}>{loc}</option>)}
            </select>
            <select value={landlordId} onChange={(e) => { setLandlordId(e.target.value); setPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Landlords</option>
              {(filters.landlords || []).map((l) => <option key={l._id} value={l._id}>{l.name} ({l.email})</option>)}
            </select>
            <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Types</option>
              {(filters.types || []).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="flagged">Flagged</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <DataTable
            columns={propertyColumns}
            data={data?.items || []}
            isLoading={isLoading}
            pagination={data?.pagination}
            onPageChange={setPage}
            emptyMessage="No properties match your filters."
          />
        </div>
      )}

      {activeTab === "tenants" && (
        <div className="space-y-4">
          {/* ODPA/ODPP Privacy Notice Banner */}
          <Card className="border-[#059669]/30 bg-emerald-50/60 dark:bg-emerald-950/20 shadow-xs rounded-xl">
            <CardContent className="p-3 flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
              <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
              <span>
                <strong>ODPP Data Privacy Active:</strong> Personal tenant names, phone numbers, emails, and ID numbers are strictly hidden from Super Admin views. Aggregated occupancy and lease telemetry per property are displayed below.
              </span>
            </CardContent>
          </Card>

          {/* Summary Counts */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard title="Total Registered Tenants" value={tenantSummary.totalRegisteredTenants || 0} icon={Users} accent="emerald" />
            <StatCard title="Active Tenancies" value={tenantSummary.activeTenancies || 0} icon={UserCheck} accent="navy" />
            <StatCard title="Past / Vacated" value={tenantSummary.pastTenancies || 0} icon={History} accent="amber" />
            <StatCard title="Properties Covered" value={tenantSummary.propertiesCovered || 0} icon={Home} accent="emerald" />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/85 dark:border-slate-800 shadow-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <Input
                value={tenantSearch}
                onChange={(e) => { setTenantSearch(e.target.value); setTenantPage(1); }}
                placeholder="Filter by property or landlord..."
                className="pl-8 h-8.5 text-xs rounded-lg"
              />
            </div>
            <select value={tenantPropId} onChange={(e) => { setTenantPropId(e.target.value); setTenantPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Registered Properties</option>
              {registeredProperties.map((p) => (
                <option key={p._id} value={p._id}>{p.name} ({p.tenantCount} tenants)</option>
              ))}
            </select>
            <select value={tenantLandlordId} onChange={(e) => { setTenantLandlordId(e.target.value); setTenantPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Landlords</option>
              {registeredLandlords.map((l) => (
                <option key={l._id} value={l._id}>{l.companyName || l.name} ({l.email})</option>
              ))}
            </select>
          </div>

          <DataTable
            columns={tenantColumns}
            data={tenantsData?.items || []}
            isLoading={tenantsLoading}
            pagination={tenantsData?.pagination}
            onPageChange={setTenantPage}
            emptyMessage="No registered properties found for tenant occupancy tracking."
          />
        </div>
      )}
    </div>
  );
}
