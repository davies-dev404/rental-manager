import React from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useAdminAuth } from "../hooks/useAdminAuth";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import { EmptyState, ErrorState } from "../components/ui/StateViews";
import StatCard from "../components/StatCard";
import RevenueChart from "../components/RevenueChart";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  Building2,
  Home,
  Layers,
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
  Clock,
  Calendar
} from "lucide-react";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { user, hasPermission } = useAdminAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const canSee = (perm) => (typeof hasPermission === "function" ? hasPermission(perm) : true);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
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

  const adminName = user?.name ? user.name.split(" ")[0] : "Administrator";
  const todayLabel = new Date().toLocaleDateString("en-KE", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric"
  });

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Command Overview"
          title={`Welcome back, ${adminName}`}
          description="Operational and financial overview across MakaziFlow."
        />
        <Card className="bg-white border border-[#EAECF0] rounded-2xl">
          <ErrorState
            title="Unable to load dashboard telemetry"
            description="Could not reach the Msimamizi dashboard service. Please retry."
            onRetry={() => refetch()}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        eyebrow={todayLabel}
        title={`Welcome back, ${adminName}`}
        description="Unified administrative overview across landlord portfolios, verified rent collections, MakaziFlow SaaS subscriptions, eTIMS tax compliance, and support operations."
        actions={
          <>
            {canSee("can_manage_users") && (
              <Button
                size="sm"
                onClick={() => setLocation(adminHref("/users"))}
                className="bg-[#168F83] hover:bg-[#12786E] text-white text-xs h-8.5 rounded-xl cursor-pointer shadow-2xs"
              >
                <Users className="w-3.5 h-3.5 mr-1.5" /> Members / Landlords
              </Button>
            )}
            {canSee("can_view_transactions") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLocation(adminHref("/payments?tab=reconciliation"))}
                className="bg-white border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] hover:border-[#168F83]/30 text-xs h-8.5 rounded-xl cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5 mr-1.5 text-[#168F83]" /> Financial Recon
              </Button>
            )}
            {canSee("can_manage_subscriptions") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLocation(adminHref("/subscriptions"))}
                className="bg-white border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] hover:border-[#168F83]/30 text-xs h-8.5 rounded-xl cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 mr-1.5 text-[#168F83]" /> Subscriptions
              </Button>
            )}
            {canSee("can_manage_support") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLocation(adminHref("/support"))}
                className="bg-white border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] hover:border-[#168F83]/30 text-xs h-8.5 rounded-xl cursor-pointer"
              >
                <LifeBuoy className="w-3.5 h-3.5 mr-1.5 text-[#168F83]" /> Support
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => refetch()}
              disabled={isFetching}
              className="bg-white border-[#EAECF0] text-[#667085] hover:text-[#168F83] hover:bg-[#E7F7F4] text-xs h-8.5 rounded-xl cursor-pointer"
              title="Refresh Live Telemetry"
              aria-label="Refresh Live Telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin text-[#168F83]" : ""}`} />
            </Button>
          </>
        }
      />

      {/* Workspace Hygiene & System Notifications */}
      {(hasDemoLeftovers || (m.activeLandlords || 0) > 1 || (feeds.systemNotifications || []).length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(hasDemoLeftovers || (m.activeLandlords || 0) > 1) && (
            <Card className="border-[#EAECF0] bg-white rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-semibold text-[#101828]">
                    Workspace Hygiene &amp; Active Landlord Focus
                  </p>
                  <p className="text-[11px] text-[#667085] mt-0.5">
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
                      className="text-xs text-[#344054] border-[#EAECF0] hover:bg-[#F5F7F9] rounded-xl cursor-pointer h-8"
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
            <Card className="border-amber-200 bg-amber-50/70 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <Bell className="w-4 h-4 text-amber-600" />
                  <span>System Notifications ({feeds.systemNotifications.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {feeds.systemNotifications.slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      className="bg-white border border-amber-200/70 rounded-xl px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-[#101828] truncate">{n.title}</p>
                      <p className="text-[11px] text-[#667085] mt-0.5 line-clamp-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Tier 1: 4 Primary Revenue & Portfolio KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          variant="hero"
          title="Total Revenue (Monthly SaaS)"
          badge="MakaziFlow"
          value={isLoading ? "…" : `${currency} ${Number(m.monthlyPlatformRevenue || 0).toLocaleString()}`}
          subtitle={`Lifetime SaaS Revenue: ${currency} ${Number(m.totalPlatformRevenue || 0).toLocaleString()}`}
          icon={TrendingUp}
          accent="teal"
          onClick={canSee("can_manage_subscriptions") ? () => setLocation(adminHref("/subscriptions")) : null}
        />
        <StatCard
          variant="hero"
          title="Rent Collections Volume"
          badge="Settled"
          value={isLoading ? "…" : `${currency} ${Number(m.landlordRentalRevenueTotal || 0).toLocaleString()}`}
          subtitle={`${m.landlordPaymentsCount || 0} rent records · ${m.totalPaymentsProcessed || 0} gateway txns`}
          icon={CreditCard}
          accent="slate"
          onClick={canSee("can_view_transactions") ? () => setLocation(adminHref("/payments")) : null}
        />
        <StatCard
          variant="hero"
          title="Portfolio Occupancy"
          badge={`${occupancyPct}%`}
          value={isLoading ? "…" : `${m.occupiedUnits || 0} / ${m.totalUnits || 0} Units`}
          subtitle={`${m.totalProperties || 0} properties · ${m.vacantUnits || 0} vacant unit(s)`}
          icon={Building2}
          accent="teal"
          onClick={canSee("can_manage_users") ? () => setLocation(adminHref("/properties")) : null}
        />
        <StatCard
          variant="hero"
          title="Active Subscriptions"
          value={isLoading ? "…" : m.activeSubscriptions || 0}
          subtitle={`${m.activeLandlords || 0} active landlords · ${m.expiredSubscriptions || 0} expired`}
          icon={Award}
          accent="slate"
          onClick={canSee("can_manage_subscriptions") ? () => setLocation(adminHref("/subscriptions")) : null}
        />
      </div>

      {/* Tier 2: 8 Operational KPI Pulse Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        <StatCard
          title="Members / Landlords"
          value={isLoading ? "…" : m.activeLandlords || 0}
          subtitle={`${m.totalUsers || 0} total`}
          icon={Users}
          accent="teal"
          onClick={canSee("can_manage_users") ? () => setLocation(adminHref("/users")) : null}
        />
        <StatCard
          title="Total Properties"
          value={isLoading ? "…" : m.totalProperties || 0}
          subtitle={`${m.totalUnits || 0} units`}
          icon={Building2}
          accent="slate"
          onClick={canSee("can_manage_users") ? () => setLocation(adminHref("/properties")) : null}
        />
        <StatCard
          title="Registered Tenants"
          value={isLoading ? "…" : m.totalTenants || 0}
          subtitle={`${m.occupiedUnits || 0} occupied`}
          icon={Home}
          accent="teal"
          onClick={canSee("can_manage_users") ? () => setLocation(adminHref("/tenants")) : null}
        />
        <StatCard
          title="Grace Period Subs"
          value={isLoading ? "…" : m.graceSubscriptions || 0}
          subtitle={`${m.expiredSubscriptions || 0} expired`}
          icon={Calendar}
          accent="amber"
          onClick={canSee("can_manage_subscriptions") ? () => setLocation(adminHref("/subscriptions")) : null}
        />
        <StatCard
          title="Pending Payments"
          value={isLoading ? "…" : m.pendingPayments || 0}
          subtitle={`${m.failedPayments || 0} failed`}
          icon={Clock}
          accent={(m.pendingPayments || 0) > 0 ? "amber" : "slate"}
          onClick={canSee("can_view_transactions") ? () => setLocation(adminHref("/payments")) : null}
        />
        <StatCard
          title="Discrepancies"
          value={isLoading ? "…" : m.unmatchedCallbacksCount || 0}
          subtitle="Unmatched"
          icon={AlertCircle}
          accent={(m.unmatchedCallbacksCount || 0) > 0 ? "rose" : "teal"}
          onClick={canSee("can_view_transactions") ? () => setLocation(adminHref("/payments?tab=reconciliation")) : null}
        />
        <StatCard
          title="Support Requests"
          value={isLoading ? "…" : m.openSupportTickets || 0}
          subtitle="Open tickets"
          icon={LifeBuoy}
          accent={(m.openSupportTickets || 0) > 0 ? "amber" : "teal"}
          onClick={canSee("can_manage_support") ? () => setLocation(adminHref("/support")) : null}
        />
        <StatCard
          title="Suspended Accounts"
          value={isLoading ? "…" : m.suspendedAccounts || 0}
          subtitle={`${m.pendingVerificationAccounts || 0} pending KYC`}
          icon={Ban}
          accent={(m.suspendedAccounts || 0) > 0 ? "rose" : "slate"}
          onClick={canSee("can_manage_users") ? () => setLocation(adminHref("/users")) : null}
        />
      </div>

      {/* Tier 3: Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <RevenueChart
            title="Revenue Analytics (Last 6 Months)"
            subtitle="MakaziFlow SaaS subscription revenue vs. landlord tenant rent volume (KES)"
            type="bar"
            height={280}
            data={charts.revenueAnalytics || []}
            headerAction={
              canSee("can_view_transactions") && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLocation(adminHref("/payments?tab=reconciliation"))}
                  className="h-7 px-2.5 text-[11px] rounded-xl border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] cursor-pointer"
                >
                  Reconcile
                </Button>
              )
            }
          />
        </div>
        <RevenueChart
          title="Subscription Plan Mix"
          subtitle="Active, trial & grace accounts by tier"
          type="pie"
          height={280}
          data={charts.subscriptionDistribution || []}
          headerAction={
            canSee("can_manage_subscriptions") && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLocation(adminHref("/subscriptions"))}
                className="h-7 px-2.5 text-[11px] rounded-xl border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] cursor-pointer"
              >
                Plans
              </Button>
            )
          }
        />
      </div>

      <RevenueChart
        title="User Growth (Last 6 Months)"
        subtitle="Member & landlord onboarding velocity across MakaziFlow"
        type="line"
        height={230}
        data={charts.userRegistrationGrowth || []}
      />

      {/* Tier 4: Operational Overview (Recent Transactions + Feeds) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Transactions */}
        <Card className="bg-white border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)] rounded-2xl">
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-bold text-[#101828] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#168F83]" /> Recent Transactions
              </CardTitle>
              <CardDescription className="text-[11px] text-[#667085]">Latest platform gateway &amp; rent settlements</CardDescription>
            </div>
            {canSee("can_view_transactions") && (
              <button
                type="button"
                onClick={() => setLocation(adminHref("/payments"))}
                className="text-[11px] font-semibold text-[#168F83] hover:underline cursor-pointer shrink-0"
              >
                View All
              </button>
            )}
          </CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {(feeds.recentTransactions || []).length === 0 ? (
              <EmptyState icon={CreditCard} title="No transactions yet" description="Settled gateway and rent payments will appear here." />
            ) : (
              feeds.recentTransactions.slice(0, 8).map((txn) => (
                <div
                  key={txn._id}
                  onClick={
                    canSee("can_view_transactions") && txn.internalTransactionId
                      ? () => setLocation(adminHref(`/payments/${txn._id}`))
                      : undefined
                  }
                  className={`border border-[#EAECF0] rounded-xl p-2.5 flex items-center justify-between gap-2 transition ${
                    canSee("can_view_transactions") && txn.internalTransactionId
                      ? "hover:bg-[#E7F7F4]/40 hover:border-[#168F83]/30 cursor-pointer"
                      : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#101828] truncate">
                      {txn.internalTransactionId || txn.reference || txn.payerName || "Payment Record"}
                    </p>
                    <p className="text-[11px] text-[#667085] truncate">
                      {txn.provider || txn.method || "Gateway"} ·{" "}
                      {txn.createdAt ? new Date(txn.createdAt).toLocaleDateString("en-KE") : "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <p className="font-bold text-[#101828] tabular-nums">
                        {txn.currency || currency} {Number(txn.amountPaid || txn.amount || 0).toLocaleString()}
                      </p>
                      <StatusBadge
                        variant={
                          ["paid", "completed", "settled", "success"].includes(String(txn.status || "").toLowerCase())
                            ? "teal"
                            : ["failed", "reversed"].includes(String(txn.status || "").toLowerCase())
                            ? "danger"
                            : "warning"
                        }
                      >
                        {txn.status || "pending"}
                      </StatusBadge>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Activities Timeline */}
        <Card className="bg-white border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)] rounded-2xl">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-[#101828] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#168F83]" /> Recent Activities
              </CardTitle>
              <CardDescription className="text-[11px] text-[#667085]">Latest platform &amp; admin audit events</CardDescription>
            </div>
            {canSee("can_manage_team") && (
              <button
                type="button"
                onClick={() => setLocation(adminHref("/activity"))}
                className="text-[11px] font-semibold text-[#168F83] hover:underline cursor-pointer"
              >
                Audit Log
              </button>
            )}
          </CardHeader>
          <CardContent className="space-y-3 max-h-80 overflow-y-auto text-xs">
            {(feeds.recentActivities || []).length === 0 ? (
              <EmptyState icon={Activity} title="No recent activity" description="Administrative actions and system events appear here." />
            ) : (
              feeds.recentActivities.map((act) => (
                <div key={act._id} className="relative pl-4 border-l-2 border-[#EAECF0] pb-2 last:pb-0">
                  <span className="absolute -left-1.25 top-1 w-2 h-2 rounded-full bg-[#168F83]" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#101828] truncate">{act.action}</span>
                    <StatusBadge variant="neutral">{act.source || "audit"}</StatusBadge>
                  </div>
                  <p className="text-[11px] text-[#667085] mt-0.5 line-clamp-2">{act.description || act.actor}</p>
                  <p className="text-[10px] text-[#98A2B3] mt-0.5">
                    {act.timestamp ? new Date(act.timestamp).toLocaleString("en-KE") : "—"}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Transactions by Property */}
        <Card className="bg-white border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)] rounded-2xl">
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-bold text-[#101828] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#168F83]" /> Transactions by Property
              </CardTitle>
              <CardDescription className="text-[11px] text-[#667085]">Settled rent totals per property</CardDescription>
            </div>
            {canSee("can_view_transactions") && (
              <button
                type="button"
                onClick={() => setLocation(adminHref("/payments"))}
                className="text-[11px] font-semibold text-[#168F83] hover:underline cursor-pointer shrink-0"
              >
                All Payments
              </button>
            )}
          </CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {(feeds.propertyTransactions || []).length === 0 ? (
              <EmptyState icon={Building2} title="No property transactions" description="Settled property rent totals will appear here." />
            ) : (
              feeds.propertyTransactions.map((p) => (
                <button
                  key={p.propertyId}
                  type="button"
                  onClick={() => setLocation(adminHref(`/payments?propertyId=${p.propertyId}`))}
                  className="w-full text-left border border-[#EAECF0] rounded-xl p-2.5 flex items-center justify-between gap-2 hover:bg-[#E7F7F4]/40 hover:border-[#168F83]/30 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#E7F7F4] text-[#168F83] flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#101828] truncate">{p.propertyName}</p>
                      <p className="text-[11px] text-[#667085] truncate">
                        {p.landlordName} · {p.paymentCount || 0} {p.paymentCount === 1 ? "payment" : "payments"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-1.5">
                    <div>
                      <p className="font-bold text-[#101828] tabular-nums">
                        {p.currency || currency} {Number(p.totalPaid || 0).toLocaleString()}
                      </p>
                      <span className="text-[9.5px] font-semibold uppercase text-[#168F83]">Total Paid</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-[#98A2B3]" />
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* New Landlord Registrations */}
        <Card className="bg-white border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.03)] rounded-2xl">
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-bold text-[#101828] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#168F83]" /> Recent Registrations
              </CardTitle>
              <CardDescription className="text-[11px] text-[#667085]">Click any landlord to view full 360 profile</CardDescription>
            </div>
            {canSee("can_manage_users") && (
              <button
                type="button"
                onClick={() => setLocation(adminHref("/users"))}
                className="text-[11px] font-semibold text-[#168F83] hover:underline cursor-pointer shrink-0"
              >
                View All
              </button>
            )}
          </CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {(feeds.newRegistrations || []).length === 0 ? (
              <EmptyState icon={Users} title="No recent registrations" description="Newly registered landlords and operators appear here." />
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
                    className="w-full text-left border border-[#EAECF0] rounded-xl p-2.5 flex items-center justify-between gap-2 hover:bg-[#E7F7F4]/40 hover:border-[#168F83]/30 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/20 text-[11px] font-bold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#101828] truncate">{u.name}</p>
                        <p className="text-[11px] text-[#667085] truncate">{u.email}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex items-center gap-1.5">
                      <div>
                        <StatusBadge variant="teal">{displayRole}</StatusBadge>
                        <p className="text-[10px] text-[#98A2B3] mt-0.5">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-KE") : "—"}
                        </p>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#98A2B3]" />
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
