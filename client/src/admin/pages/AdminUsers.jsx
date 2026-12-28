import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useAdminAuth } from "../hooks/useAdminAuth";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";
import {
  Search,
  Eye,
  Edit3,
  UserPlus,
  Users,
  UserCheck,
  UserRoundPlus,
  ShieldCheck,
  Clock3,
  Download,
  Ban,
  CheckCircle2,
  RotateCcw,
  ExternalLink
} from "lucide-react";

const STATUS_BADGE = {
  active: "bg-emerald-100 text-emerald-700 border-emerald-200",
  suspended: "bg-rose-100 text-rose-700 border-rose-200",
  pending_verification: "bg-amber-100 text-amber-700 border-amber-200",
  deactivated: "bg-slate-200 text-slate-700 border-slate-300"
};
const CHART_COLORS = ["#059669", "#dc2626"];

function formatMonth(month) {
  const [year, value] = String(month || "").split("-");
  return value ? new Date(Number(year), Number(value) - 1).toLocaleDateString("en", { month: "short" }) : month;
}

export default function AdminUsers() {
  const [, setLocation] = useLocation();
  const { hasPermission } = useAdminAuth();
  const canImpersonate = hasPermission("can_impersonate");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [verification, setVerification] = useState("all");
  const [county, setCounty] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [impersonateTarget, setImpersonateTarget] = useState(null);
  const [exportingFormat, setExportingFormat] = useState("");

  const queryParams = { search, role: "landlords", status, verification, county, startDate, endDate, page, limit: 15 };
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-users", queryParams],
    queryFn: () => adminService.getUsers(queryParams)
  });
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["admin-landlord-stats"],
    queryFn: adminService.getLandlordStats
  });

  const statusMutation = useMutation({
    mutationFn: ({ landlord, accountStatus, reason }) =>
      adminService.updateUserStatus(landlord._id, { accountStatus, reason }),
    onSuccess: (result) => {
      toast({ title: "Landlord Status Updated", description: `${result.user?.name} is now ${result.user?.accountStatus}.` });
      setConfirmStatus(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-landlord-stats"] });
    },
    onError: (error) => toast({ variant: "destructive", title: "Status Update Failed", description: error.message })
  });

  const impersonateMutation = useMutation({
    mutationFn: ({ landlord, reason }) => adminService.startImpersonation(landlord._id, reason),
    onSuccess: (result) => {
      setImpersonateTarget(null);
      const sessionPayload = encodeURIComponent(
        JSON.stringify({ token: result.token, ...(result.targetUser || {}) })
      );
      const isProdMsimamizi =
        typeof window !== "undefined" && window.location.hostname === "msimamizi.makaziflow.co.ke";
      const baseOrigin = isProdMsimamizi ? "https://makaziflow.co.ke" : window.location.origin;
      window.open(`${baseOrigin}/#impersonate=${sessionPayload}`, "_blank", "noopener");
      toast({
        title: "Impersonation session started",
        description: "Opened read-only landlord portal in a new tab (expires in 30 minutes)."
      });
    },
    onError: (error) =>
      toast({ variant: "destructive", title: "Impersonation failed", description: error.message })
  });

  const handleExport = async (format) => {
    setExportingFormat(format);
    try {
      await adminService.exportReport("landlords", format, {
        period: "all",
        county,
        status,
        verification,
        startDate,
        endDate
      });
      toast({ title: "Export Ready", description: `Landlord report downloaded as ${format.toUpperCase()}.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Export Failed", description: error.message });
    } finally {
      setExportingFormat("");
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setVerification("all");
    setCounty("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const columns = [
    {
      key: "landlordCode",
      label: "Landlord ID",
      render: (landlord) => (
        <span className="font-mono font-semibold text-[#0B2228] dark:text-emerald-300">
          {landlord.landlordCode || `MF-${String(landlord._id).slice(-8).toUpperCase()}`}
        </span>
      )
    },
    {
      key: "name",
      label: "Landlord",
      render: (landlord) => (
        <div className="min-w-40">
          <p className="font-bold text-slate-900 dark:text-white">{landlord.name}</p>
          <p className="text-[11px] text-slate-500">{landlord.email}</p>
          <p className="text-[11px] text-slate-500">{landlord.phone || "Phone not provided"}</p>
        </div>
      )
    },
    {
      key: "identificationNumber",
      label: "ID / Passport",
      render: (landlord) => <span className="font-mono text-slate-600 dark:text-slate-300">{landlord.identificationNumber || "—"}</span>
    },
    {
      key: "portfolio",
      label: "Portfolio",
      render: (landlord) => (
        <div className="min-w-36">
          <p className="font-semibold text-slate-800 dark:text-slate-200">{landlord.propertyCount || 0} properties · {landlord.unitCount || 0} units</p>
          <p className="text-[10.5px] text-slate-500">{landlord.occupiedUnitCount || 0} occupied · {landlord.tenantCount || 0} tenants</p>
          <p className="text-[10.5px] font-semibold text-[#059669]">KES {Number(landlord.revenueGenerated || 0).toLocaleString()} collected</p>
        </div>
      )
    },
    {
      key: "county",
      label: "County",
      render: (landlord) => <span className="text-slate-600 dark:text-slate-300">{landlord.county || "—"}</span>
    },
    {
      key: "accountStatus",
      label: "Status / Verification",
      render: (landlord) => (
        <div className="flex flex-col items-start gap-1">
          <Badge variant="outline" className={`text-[10px] capitalize ${STATUS_BADGE[landlord.accountStatus] || ""}`}>
            {String(landlord.accountStatus || "active").replace(/_/g, " ")}
          </Badge>
          <span className={`text-[10px] ${landlord.isVerified ? "text-emerald-700" : "text-amber-700"}`}>
            {landlord.isVerified ? "Verified" : "Pending verification"}
          </span>
        </div>
      )
    },
    {
      key: "createdAt",
      label: "Registered",
      render: (landlord) => <span className="text-slate-500 whitespace-nowrap">{landlord.createdAt ? new Date(landlord.createdAt).toLocaleDateString("en-KE") : "—"}</span>
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (landlord) => {
        const nextStatus = landlord.accountStatus === "active"
          ? "suspended"
          : ["suspended", "deactivated"].includes(landlord.accountStatus)
            ? "active"
            : null;
        return (
          <div className="flex justify-end gap-1">
          {canImpersonate && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setImpersonateTarget(landlord)}
            title="View landlord portal (audited 30-min read-only session)"
            aria-label={`View Portal for ${landlord.name}`}
            className="h-8 px-2 text-[11px] cursor-pointer rounded-lg text-amber-700 border-amber-200 hover:bg-amber-50"
          >
            <ExternalLink className="w-3.5 h-3.5 mr-1" /> View Portal
          </Button>
          )}
          <Button
            size="icon"
            variant="outline"
            onClick={() => setLocation(adminHref(`/users/${landlord._id}`))}
            title="View landlord portfolio and profile"
            aria-label={`View ${landlord.name}`}
            className="h-8 w-8 p-0 cursor-pointer rounded-lg"
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="outline"
            onClick={() => setLocation(adminHref(`/users/${landlord._id}/edit`))}
            title="Edit landlord"
            aria-label={`Edit ${landlord.name}`}
            className="h-8 w-8 p-0 cursor-pointer rounded-lg"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </Button>
          {nextStatus && (
            <Button
              size="icon"
              variant="outline"
              onClick={() => setConfirmStatus({ landlord, accountStatus: nextStatus })}
              title={nextStatus === "suspended" ? "Suspend landlord" : "Activate landlord"}
              aria-label={`${nextStatus === "suspended" ? "Suspend" : "Activate"} ${landlord.name}`}
              className={`h-8 w-8 p-0 cursor-pointer rounded-lg ${nextStatus === "suspended" ? "text-rose-600" : "text-emerald-700"}`}
            >
              {nextStatus === "suspended" ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            </Button>
          )}
          </div>
        );
      }
    }
  ];

  const accountStatusData = [
    { name: "Active", value: stats?.activeLandlords || 0 },
    { name: "Inactive", value: stats?.inactiveLandlords || 0 }
  ].filter((entry) => entry.value > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B2228] dark:text-white">Members / Landlords</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage landlord profiles, property portfolios, tenant occupancy, and collected rent.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["csv", "xlsx", "pdf"].map((format) => (
            <Button
              key={format}
              size="sm"
              variant="outline"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport(format)}
              className="h-8 text-xs capitalize cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              {exportingFormat === format ? "Exporting..." : format === "xlsx" ? "Excel" : format}
            </Button>
          ))}
          <Button
            size="sm"
            onClick={() => setLocation(adminHref("/users/new"))}
            className="h-8 bg-[#059669] hover:bg-[#047857] text-white text-xs cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Add Landlord
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard title="Total Landlords" value={statsLoading ? "…" : stats?.totalLandlords || 0} icon={Users} accent="navy" />
        <StatCard title="Active Landlords" value={statsLoading ? "…" : stats?.activeLandlords || 0} icon={UserCheck} accent="emerald" />
        <StatCard title="New Today" value={statsLoading ? "…" : stats?.newToday || 0} icon={UserRoundPlus} accent="teal" />
        <StatCard title="New This Month" value={statsLoading ? "…" : stats?.newThisMonth || 0} icon={Clock3} accent="amber" />
        <StatCard title="Verified Landlords" value={statsLoading ? "…" : stats?.verifiedLandlords || 0} icon={ShieldCheck} accent="emerald" />
        <StatCard title="Pending Verification" value={statsLoading ? "…" : stats?.pendingVerification || 0} icon={Clock3} accent="rose" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-4 shadow-xs xl:col-span-1">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-3">Landlord Registrations · 6 Months</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.registrationTrend || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickFormatter={formatMonth} tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={28} />
                <Tooltip labelFormatter={formatMonth} />
                <Area type="monotone" dataKey="count" name="New landlords" stroke="#059669" fill="#059669" fillOpacity={0.16} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-3">Active vs Inactive</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={accountStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72} label>
                  {accountStatusData.map((entry, index) => <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-3">Landlords by County</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.countyDistribution || []} layout="vertical" margin={{ left: 8, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="county" width={76} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" name="Landlords" fill="#059669" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0B2228] dark:text-white">Landlord Portfolio Directory</h2>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] text-slate-500">Select a landlord to view properties and collections.</span>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="h-8 text-xs cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Refresh
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/85 dark:border-slate-800 shadow-xs">
          <div className="relative sm:col-span-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search landlord name, ID, email, or phone..."
              className="pl-8 h-8.5 text-xs"
            />
          </div>
          <select value={county} onChange={(e) => { setCounty(e.target.value); setPage(1); }} className="h-8.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs">
            <option value="all">All Counties</option>
            {(data?.filters?.counties || []).map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-8.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs">
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending_verification">Pending verification</option>
            <option value="deactivated">Deactivated</option>
          </select>
          <select value={verification} onChange={(e) => { setVerification(e.target.value); setPage(1); }} className="h-8.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs">
            <option value="all">All Verification</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending verification</option>
          </select>
          <Input type="date" aria-label="Registered from" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} className="h-8.5 text-xs" />
          <Input type="date" aria-label="Registered to" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} className="h-8.5 text-xs" />
          <Button variant="outline" size="sm" onClick={resetFilters} className="h-8.5 text-xs cursor-pointer">
            Reset filters
          </Button>
        </div>
        {isError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-center text-xs text-rose-700">
            Could not load landlord records. Please refresh and try again.
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={data?.items || []}
            isLoading={isLoading}
            pagination={data?.pagination}
            onPageChange={setPage}
            emptyMessage="No landlords match the selected filters."
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmStatus)}
        onOpenChange={(open) => { if (!open) setConfirmStatus(null); }}
        title={confirmStatus?.accountStatus === "suspended" ? "Suspend landlord account?" : "Reactivate landlord account?"}
        description={confirmStatus?.accountStatus === "suspended"
          ? `This will revoke active sessions for ${confirmStatus?.landlord?.name}. Properties and financial history will remain unchanged.`
          : `This will reactivate ${confirmStatus?.landlord?.name}'s account.`}
        confirmLabel={confirmStatus?.accountStatus === "suspended" ? "Suspend Account" : "Reactivate Account"}
        confirmVariant={confirmStatus?.accountStatus === "suspended" ? "destructive" : "default"}
        requireReason={confirmStatus?.accountStatus === "suspended"}
        reasonLabel="Reason for suspension"
        isPending={statusMutation.isPending}
        onConfirm={(reason) => statusMutation.mutate({
          ...confirmStatus,
          reason
        })}
      />
      <ConfirmDialog
        open={Boolean(impersonateTarget)}
        onOpenChange={(open) => { if (!open) setImpersonateTarget(null); }}
        title={`View Portal as ${impersonateTarget?.name || "Landlord"}?`}
        description="Starts a 30-minute read-only support session. Enter a Ticket ID or support reason—this session is recorded in Security & Audit Logs."
        confirmLabel="Open Landlord Portal"
        confirmVariant="default"
        requireReason={true}
        reasonLabel="Support Ticket ID or Reason (e.g. Ticket #402 – Checking M-Pesa reconciliation)"
        isPending={impersonateMutation.isPending}
        onConfirm={(reason) => impersonateMutation.mutate({ landlord: impersonateTarget, reason })}
      />
    </div>
  );
}
