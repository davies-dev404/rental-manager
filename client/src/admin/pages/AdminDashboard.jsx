import React from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import StatCard from "../components/StatCard";
import RevenueChart from "../components/RevenueChart";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users,
  UserCheck,
  Building2,
  Home,
  Layers,
  CheckCircle2,
  DoorOpen,
  CreditCard,
  TrendingUp,
  Award,
  AlertCircle,
  Ban,
  RefreshCw,
  Bell,
  Activity,
  Trash2,
  ChevronRight,
  Scale,
  LifeBuoy,
  Sparkles
} from "lucide-react";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: adminService.getDashboard,
    staleTime: 30_000
  });

  const clearDemoMutation = useMutation({
    mutationFn: () => adminService.clearDemoData(),
    onSuccess: (res) => {
      toast({
        title: "Demo Data Cleared",
        description: `Removed ${res.deletedProperties || 0} demo properties, ${res.deletedTenants || 0} demo tenants, and ${res.deletedPayments || 0} demo payments.`
      });
      queryClient.invalidateQueries();
    },
    onError: (err) => toast({ variant: "destructive", title: "Cleanup Failed", description: err.message })
  });

  const cleanupTestAccountsMutation = useMutation({
    mutationFn: () => adminService.cleanupTestAccounts(["kipsoidavis@gmail.com"]),
    onSuccess: (res) => {
      toast({
        title: "Dashboard Focused on kipsoidavis@gmail.com",
        description: `Cleared ${res.deletedUsers || 0} test user(s) & ${res.deletedProperties || 0} test properties.`
      });
      queryClient.invalidateQueries();
    },
    onError: (err) => toast({ variant: "destructive", title: "Cleanup Failed", description: err.message })
  });

  const m = data?.metrics || {};
  const charts = data?.charts || {};
  const feeds = data?.feeds || {};
  const currency = m.currency || "KES";
  const hasDemoLeftovers = (m.demoPropertiesRemaining || 0) > 0 || (m.demoUsersRemaining || 0) > 0;

  const occupancyPct =
    (m.totalUnits || 0) > 0 ? Math.round(((m.occupiedUnits || 0) / m.totalUnits) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Executive SaaS 360 Hero Command Strip */}
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#08172b] via-[#0d2240] to-[#113159] text-white p-5 sm:p-6 shadow-md border border-white/10">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#00a99d]/15 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00a99d]/15 border border-[#00a99d]/30 text-[10.5px] font-semibold text-[#00d4c8]">
              <Sparkles className="w-3 h-3" />
              SaaS 360° Executive Control Centre
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Platform Overview &amp; Multi-Tenant Telemetry
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl">
              Unified real-time command across landlord portfolios, verified rent collections, AfriNexTech SaaS subscriptions, eTIMS tax compliance, and live support operations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => setLocation(adminHref("/users"))}
              className="bg-[#00a99d] hover:bg-[#008f85] text-white text-xs h-8.5 rounded-xl cursor-pointer shadow-xs"
            >
              <Users className="w-3.5 h-3.5 mr-1.5" /> User 360°
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref("/payments?tab=reconciliation"))}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-8.5 rounded-xl cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5 mr-1.5 text-[#00d4c8]" /> Financial Recon
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref("/subscriptions"))}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-8.5 rounded-xl cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 mr-1.5 text-[#00d4c8]" /> Subscriptions
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref("/support"))}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-8.5 rounded-xl cursor-pointer"
            >
              <LifeBuoy className="w-3.5 h-3.5 mr-1.5 text-[#00d4c8]" /> Support
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refetch()}
              disabled={isFetching}
              className="bg-white/5 hover:bg-white/15 text-slate-200 border-white/15 text-xs h-8.5 rounded-xl cursor-pointer"
              title="Refresh Live Telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>
      </div>

      {/* Workspace Hygiene & System Notifications Strip */}
      {(hasDemoLeftovers || (m.activeLandlords || 0) > 1 || (feeds.systemNotifications || []).length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {(hasDemoLeftovers || (m.activeLandlords || 0) > 1) && (
            <Card className="border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900 rounded-2xl shadow-xs">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-bold text-[#0d2240] dark:text-white">
                    Workspace Hygiene &amp; Active Test Landlord Focus
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {hasDemoLeftovers
                      ? `${m.demoPropertiesRemaining || 0} demo property record(s) & ${m.demoUsersRemaining || 0} demo account(s) excluded. `
                      : ""}
                    Focus dashboard telemetry strictly on <strong>kipsoidavis@gmail.com</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {hasDemoLeftovers && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={clearDemoMutation.isPending}
                      onClick={() => clearDemoMutation.mutate()}
                      className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 rounded-xl cursor-pointer h-8"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                      {clearDemoMutation.isPending ? "Clearing..." : "Purge Demo"}
                    </Button>
                  )}
                  {(m.activeLandlords || 0) > 1 && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={cleanupTestAccountsMutation.isPending}
                      onClick={() => cleanupTestAccountsMutation.mutate()}
                      className="text-xs text-[#0d2240] border-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer h-8"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
                      {cleanupTestAccountsMutation.isPending ? "Cleaning..." : "Focus Landlord"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {(feeds.systemNotifications || []).length > 0 && (
            <Card className="border-amber-200/80 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 rounded-2xl shadow-xs">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <Bell className="w-4 h-4 text-amber-600" />
                  <span>System Notifications ({feeds.systemNotifications.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {feeds.systemNotifications.slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      className="bg-white/95 dark:bg-slate-900/80 border border-amber-200/60 dark:border-amber-800/50 rounded-xl px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white truncate">{n.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Tier 1: 4 Executive Hero SaaS 360 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          variant="hero"
          title="Platform SaaS Revenue"
          badge="AfriNexTech"
          value={`${currency} ${Number(m.monthlyPlatformRevenue || 0).toLocaleString()}`}
          subtitle={`Lifetime SaaS Revenue: ${currency} ${Number(m.totalPlatformRevenue || 0).toLocaleString()}`}
          icon={TrendingUp}
          accent="teal"
          onClick={() => setLocation(adminHref("/subscriptions"))}
        />
        <StatCard
          variant="hero"
          title="Landlord Rent Collections"
          badge="Settled"
          value={`${currency} ${Number(m.landlordRentalRevenueTotal || 0).toLocaleString()}`}
          subtitle={`${m.landlordPaymentsCount || 0} rent records · ${m.totalPaymentsProcessed || 0} gateway txns (${currency} ${Number(m.totalProcessedVolume || 0).toLocaleString()})`}
          icon={CreditCard}
          accent="navy"
          onClick={() => setLocation(adminHref("/payments"))}
        />
        <StatCard
          variant="hero"
          title="Portfolio Occupancy Rate"
          badge={`${occupancyPct}%`}
          value={`${m.occupiedUnits || 0} / ${m.totalUnits || 0} Units`}
          subtitle={`${m.totalProperties || 0} properties · ${m.vacantUnits || 0} vacant unit(s) available`}
          icon={Building2}
          accent="teal"
          onClick={() => setLocation(adminHref("/properties"))}
        />
        <StatCard
          variant="hero"
          title="Active Landlords & Plans"
          badge="360°"
          value={isLoading ? "…" : m.activeLandlords || 0}
          subtitle={`${m.activeSubscriptions || 0} active/trial subs · ${m.totalTenants || 0} registered tenants`}
          icon={Award}
          accent="navy"
          onClick={() => setLocation(adminHref("/users"))}
        />
      </div>

      {/* Tier 2: 8 Operational Pulse Bento Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        <StatCard title="Registered Users" value={isLoading ? "…" : m.totalUsers || 0} icon={Users} accent="navy" onClick={() => setLocation(adminHref("/users"))} />
        <StatCard title="Active Landlords" value={isLoading ? "…" : m.activeLandlords || 0} icon={UserCheck} accent="teal" onClick={() => setLocation(adminHref("/users"))} />
        <StatCard title="Total Properties" value={isLoading ? "…" : m.totalProperties || 0} icon={Building2} accent="navy" onClick={() => setLocation(adminHref("/properties"))} />
        <StatCard title="Registered Tenants" value={isLoading ? "…" : m.totalTenants || 0} icon={Home} accent="emerald" onClick={() => setLocation(adminHref("/properties?tab=tenants"))} />
        <StatCard title="Total Units" value={isLoading ? "…" : m.totalUnits || 0} icon={Layers} accent="navy" onClick={() => setLocation(adminHref("/properties"))} />
        <StatCard title="Occupied Units" value={isLoading ? "…" : m.occupiedUnits || 0} icon={CheckCircle2} accent="teal" onClick={() => setLocation(adminHref("/properties"))} />
        <StatCard title="Expired Subs" value={isLoading ? "…" : m.expiredSubscriptions || 0} icon={AlertCircle} accent="amber" onClick={() => setLocation(adminHref("/subscriptions"))} />
        <StatCard title="Suspended" value={isLoading ? "…" : m.suspendedAccounts || 0} icon={Ban} accent="rose" onClick={() => setLocation(adminHref("/users"))} />
      </div>

      {/* Tier 3: Interactive Charts Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <RevenueChart
            title="Revenue Analytics (Last 6 Months)"
            subtitle="Strict separation: AfriNexTech SaaS subscription revenue vs. landlord tenant rent volume (KES)"
            type="bar"
            height={280}
            data={charts.revenueAnalytics || []}
            headerAction={
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLocation(adminHref("/payments?tab=reconciliation"))}
                className="h-7 px-2.5 text-[11px] rounded-xl cursor-pointer"
              >
                Reconcile
              </Button>
            }
          />
        </div>
        <RevenueChart
          title="Subscription Mix"
          subtitle="Active, trial & grace accounts by tier"
          type="pie"
          height={280}
          data={charts.subscriptionDistribution || []}
          headerAction={
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref("/subscriptions"))}
              className="h-7 px-2.5 text-[11px] rounded-xl cursor-pointer"
            >
              Plans
            </Button>
          }
        />
      </div>

      <RevenueChart
        title="User Registration Growth (Last 6 Months)"
        subtitle="New landlord & operator onboarding velocity across MakaziFlow"
        type="line"
        height={230}
        data={charts.userRegistrationGrowth || []}
      />

      {/* Tier 4: 360 Live Intelligence Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Activities Timeline */}
        <Card className="bg-white/95 dark:bg-slate-900/95 border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(13,34,64,0.04)] rounded-2xl">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-[#0d2240] dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#00a99d]" /> Recent Activities
              </CardTitle>
              <CardDescription className="text-[11px]">Latest platform &amp; admin audit events</CardDescription>
            </div>
            <button
              type="button"
              onClick={() => setLocation(adminHref("/activity"))}
              className="text-[11px] font-semibold text-[#00a99d] hover:underline cursor-pointer"
            >
              Audit Log
            </button>
          </CardHeader>
          <CardContent className="space-y-3 max-h-80 overflow-y-auto text-xs">
            {(feeds.recentActivities || []).length === 0 ? (
              <p className="text-slate-400 text-center py-8">No recent activity logged.</p>
            ) : (
              feeds.recentActivities.map((act) => (
                <div key={act._id} className="relative pl-4 border-l-2 border-slate-200 dark:border-slate-800 pb-2 last:pb-0">
                  <span className="absolute -left-1.25 top-1 w-2 h-2 rounded-full bg-[#00a99d]" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0d2240] dark:text-[#00d4c8] truncate">{act.action}</span>
                    <Badge variant="outline" className="text-[9.5px] uppercase shrink-0 rounded-full">{act.source}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{act.description || act.actor}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {act.timestamp ? new Date(act.timestamp).toLocaleString("en-KE") : "—"}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Transactions by Property */}
        <Card className="bg-white/95 dark:bg-slate-900/95 border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(13,34,64,0.04)] rounded-2xl">
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-bold text-[#0d2240] dark:text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#00a99d]" /> Transactions by Property
              </CardTitle>
              <CardDescription className="text-[11px]">Settled rent totals per property (ODPP compliant)</CardDescription>
            </div>
            <button
              type="button"
              onClick={() => setLocation(adminHref("/payments"))}
              className="text-[11px] font-semibold text-[#00a99d] hover:underline cursor-pointer shrink-0"
            >
              All Payments
            </button>
          </CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {(feeds.propertyTransactions || []).length === 0 ? (
              <p className="text-slate-400 text-center py-8">No property transactions recorded yet.</p>
            ) : (
              feeds.propertyTransactions.map((p) => (
                <button
                  key={p.propertyId}
                  type="button"
                  onClick={() => setLocation(adminHref(`/payments?propertyId=${p.propertyId}`))}
                  className="w-full text-left border border-slate-100 dark:border-slate-800/80 rounded-xl p-2.5 flex items-center justify-between gap-2 hover:bg-[#00a99d]/4 hover:border-[#00a99d]/30 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#0d2240]/5 dark:bg-[#00a99d]/10 text-[#00a99d] flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">{p.propertyName}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {p.landlordName} · {p.paymentCount || 0} {p.paymentCount === 1 ? "payment" : "payments"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-1.5">
                    <div>
                      <p className="font-bold text-[#0d2240] dark:text-[#00d4c8] tabular-nums">
                        {p.currency || "KES"} {Number(p.totalPaid || 0).toLocaleString()}
                      </p>
                      <span className="text-[9.5px] font-semibold uppercase text-[#00a99d]">Total Paid</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* New Landlord Registrations */}
        <Card className="bg-white/95 dark:bg-slate-900/95 border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(13,34,64,0.04)] rounded-2xl">
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-bold text-[#0d2240] dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#00a99d]" /> New Registrations
              </CardTitle>
              <CardDescription className="text-[11px]">Click any landlord to open User 360°</CardDescription>
            </div>
            <button
              type="button"
              onClick={() => setLocation(adminHref("/users"))}
              className="text-[11px] font-semibold text-[#00a99d] hover:underline cursor-pointer shrink-0"
            >
              View All
            </button>
          </CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {(feeds.newRegistrations || []).length === 0 ? (
              <p className="text-slate-400 text-center py-8">No registered landlords yet.</p>
            ) : (
              feeds.newRegistrations.map((u) => {
                const displayRole =
                  u.roleLabel ||
                  (["admin", "landlord"].includes(String(u.role || "").toLowerCase()) ? "Landlord" : u.role);
                const initials = String(u.name || "L")
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((s) => s[0].toUpperCase())
                  .join("");
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => setLocation(adminHref(`/users/${u._id}`))}
                    className="w-full text-left border border-slate-100 dark:border-slate-800/80 rounded-xl p-2.5 flex items-center justify-between gap-2 hover:bg-[#00a99d]/4 hover:border-[#00a99d]/30 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-linear-to-br from-[#0d2240] to-[#1a3a5c] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">{u.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex items-center gap-1.5">
                      <div>
                        <Badge variant="outline" className="text-[9.5px] rounded-full bg-[#00a99d]/10 text-[#0d2240] dark:text-[#00d4c8] border-[#00a99d]/30">
                          {displayRole}
                        </Badge>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-KE") : "—"}
                        </p>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
