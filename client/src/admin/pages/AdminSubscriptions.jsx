import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Layers,
  Award,
  AlertCircle,
  XCircle,
  CreditCard,
  Plus,
  Pencil,
  RefreshCw,
  TrendingUp,
  Clock,
  Receipt,
  CalendarPlus,
  CheckCircle2,
  Check,
  Sparkles,
  Loader2,
  ArrowUpRight
} from "lucide-react";

export default function AdminSubscriptions() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("overview");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Quick-settle unpaid invoice dialog state
  const [settlingInvoice, setSettlingInvoice] = useState(null);
  const [settleRef, setSettleRef] = useState("");
  const [settleNote, setSettleNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-subscriptions", statusFilter, planFilter, page],
    queryFn: () => adminService.getSubscriptions({ status: statusFilter, planCode: planFilter, page, limit: 15 })
  });

  const sweepMutation = useMutation({
    mutationFn: adminService.runExpirySweep,
    onSuccess: (res) => {
      toast({
        title: "Expiry Sweep Complete",
        description: `Warnings: ${res.summary?.warningsSent || 0}, Grace: ${res.summary?.movedToGrace || 0}, Expired: ${res.summary?.expiredCount || 0}`
      });
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Expiry Sweep Failed", description: err.message })
  });

  const extendTrialMutation = useMutation({
    mutationFn: ({ landlordId, extraDays }) =>
      adminService.extendTrial(landlordId, { extraDays, reason: `Super Admin extended trial by ${extraDays} days` }),
    onSuccess: (res) => {
      toast({
        title: "Subscription Extended (+7d)",
        description: `Extended until ${new Date(res.expiryDate).toLocaleDateString("en-KE")}.`
      });
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Failed", description: err.message })
  });

  const lifecycleMutation = useMutation({
    mutationFn: ({ subId, action }) =>
      adminService.manageSubscriptionLifecycle(subId, { action, reason: `Subscription ${action} from control centre` }),
    onSuccess: () => {
      toast({ title: "Subscription Updated", description: "Lifecycle state and unit entitlements synced." });
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Action Failed", description: err.message })
  });

  const settleInvoiceMutation = useMutation({
    mutationFn: ({ invoiceId, reference, note }) =>
      adminService.settleSubscriptionInvoice(invoiceId, { reference, note }),
    onSuccess: (res) => {
      toast({
        title: "Invoice Marked Paid",
        description: `${res.invoice?.invoiceNumber || "Subscription invoice"} settled cleanly.`
      });
      setSettlingInvoice(null);
      setSettleRef("");
      setSettleNote("");
      queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Settlement Failed", description: err.message })
  });

  const summary = data?.summary || {};
  const plans = data?.plans || [];
  const alerts = data?.alerts || {};
  const billingInvoices = data?.billingInvoices || [];
  const unpaidInvoices = alerts.unpaidInvoices || [];
  const expiring14Days = alerts.expiring14Days || [];
  const failedRenewals = alerts.failedRenewals || [];

  const columns = [
    {
      key: "landlord",
      label: "Subscriber / Landlord",
      render: (s) =>
        s.landlordId?._id ? (
          <button
            type="button"
            onClick={() => setLocation(adminHref(`/users/${s.landlordId._id}`))}
            className="text-left group cursor-pointer"
          >
            <p className="font-bold text-[#0B2228] dark:text-emerald-300 group-hover:underline">
              {s.landlordId?.name || "—"}
            </p>
            <p className="text-[11px] text-slate-500">{s.landlordId?.email}</p>
          </button>
        ) : (
          <span>—</span>
        )
    },
    {
      key: "plan",
      label: "Plan & Cycle",
      render: (s) => (
        <div>
          <p className="font-semibold text-[#0B2228] dark:text-white">{s.planName}</p>
          <p className="text-[10.5px] text-slate-500 capitalize">
            {String(s.billingCycle || "").replace(/_/g, "-")} · {s.isCustomUnlimited ? "Unlimited" : `${s.purchasedUnits} units`}
          </p>
        </div>
      )
    },
    {
      key: "price",
      label: "Amount",
      render: (s) => (
        <span className="font-bold tabular-nums text-[#0B2228] dark:text-slate-100">
          {s.currency || "KES"} {Number(s.priceAmount || 0).toLocaleString()}
        </span>
      )
    },
    {
      key: "status",
      label: "Status",
      render: (s) => (
        <Badge
          variant="outline"
          className={`text-[10px] uppercase font-semibold ${
            ["active", "trial"].includes(s.status)
              ? "bg-[#059669]/12 text-[#059669] border-[#059669]/30"
              : s.status === "grace_period"
              ? "bg-amber-50 text-amber-700 border-amber-200"
              : s.status === "expired" || s.status === "suspended"
              ? "bg-rose-50 text-[#DC2626] border-rose-200"
              : "bg-slate-100 text-slate-700 border-slate-200"
          }`}
        >
          {String(s.status || "").replace(/_/g, " ")}
        </Badge>
      )
    },
    {
      key: "dates",
      label: "Renewal / Expiry",
      render: (s) => (
        <span className="text-slate-500 tabular-nums">
          {s.expiryDate ? new Date(s.expiryDate).toLocaleDateString("en-KE") : "—"}
        </span>
      )
    },
    {
      key: "actions",
      label: "Lifecycle Actions",
      align: "right",
      render: (s) =>
        s.landlordId?._id && (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={extendTrialMutation.isPending}
              onClick={() => extendTrialMutation.mutate({ landlordId: s.landlordId._id, extraDays: 7 })}
              className="h-7 px-2 text-[10.5px] rounded-lg cursor-pointer"
              title="Extend by 7 days"
            >
              +7d
            </Button>
            {s.status === "suspended" || s.status === "expired" || s.status === "cancelled" ? (
              <Button
                size="sm"
                variant="outline"
                disabled={lifecycleMutation.isPending}
                onClick={() => lifecycleMutation.mutate({ subId: s._id, action: "activate" })}
                className="h-7 px-2 text-[10.5px] rounded-lg text-[#059669] border-[#059669]/30 hover:bg-emerald-50 cursor-pointer"
              >
                Activate
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled={lifecycleMutation.isPending}
                onClick={() => lifecycleMutation.mutate({ subId: s._id, action: "suspend" })}
                className="h-7 px-2 text-[10.5px] rounded-lg text-[#DC2626] border-rose-200 hover:bg-rose-50 cursor-pointer"
              >
                Suspend
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/subscriptions/override/${s.landlordId._id}`))}
              className="h-7 px-2.5 text-[10.5px] rounded-lg cursor-pointer"
            >
              Override
            </Button>
          </div>
        )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Title & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B2228] dark:text-white tracking-tight">
            Subscription &amp; Billing Control Centre
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track SaaS recurring revenue (MRR/ARR), trial conversions, expiring accounts, billing invoices, and configurable tiers.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            size="sm"
            variant="outline"
            disabled={sweepMutation.isPending}
            onClick={() => sweepMutation.mutate()}
            className="h-9 px-3.5 rounded-lg border-slate-200/90 bg-white dark:bg-slate-900 text-[#0B2228] dark:text-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 text-slate-500 ${sweepMutation.isPending ? "animate-spin" : ""}`} />
            Run Expiry Sweep
          </Button>
          <Button
            size="sm"
            onClick={() => setLocation(adminHref("/subscriptions/plans/new"))}
            className="h-9 px-3.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" /> New Plan
          </Button>
        </div>
      </div>

      {/* KPI Summary Strip (6 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <StatCard
          title="Monthly Recurring Revenue (MRR)"
          value={`KES ${Number(summary.mrr || 0).toLocaleString()}`}
          subtitle={`ARR KES ${Number(summary.arr || 0).toLocaleString()}`}
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Total SaaS Revenue"
          value={`KES ${Number(summary.totalSubscriptionRevenue || 0).toLocaleString()}`}
          subtitle={`${summary.paidSubscriptionCount || 0} settled txns`}
          icon={CreditCard}
          accent="navy"
        />
        <StatCard
          title="Active Subscriptions"
          value={summary.active || 0}
          subtitle={`${summary.trial || 0} on trial`}
          icon={Award}
          accent="emerald"
        />
        <StatCard
          title="Expiring Within 14 Days"
          value={summary.expiringSoonCount || 0}
          subtitle={`${summary.gracePeriod || 0} in grace period`}
          icon={Clock}
          accent={summary.expiringSoonCount > 0 ? "amber" : "emerald"}
        />
        <StatCard
          title="Trial Conversion Rate"
          value={`${summary.trialConversionRate || 0}%`}
          subtitle="Paid vs trialed landlords"
          icon={Sparkles}
          accent="navy"
        />
        <StatCard
          title="Churn Rate"
          value={`${summary.churnRate || 0}%`}
          subtitle={`${summary.expired || 0} exp · ${summary.cancelled || 0} canc`}
          icon={XCircle}
          accent={summary.churnRate > 15 ? "rose" : "amber"}
        />
      </div>

      {/* Segmented Pill Sub-Navigation Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-1.5 overflow-x-auto shadow-xs">
        <nav className="flex items-center gap-1 min-w-max">
          {[
            { id: "overview", label: "Alerts & Plans Overview", icon: Layers },
            { id: "subscribers", label: "Subscriptions & Lifecycle Actions", icon: Award },
            { id: "invoices", label: `Billing & Subscription Invoices (${billingInvoices.length})`, icon: Receipt }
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

      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* 3-Column Actionable Alert Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Column 1: Expiring Within 14 Days */}
            <Card className="bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800 rounded-xl shadow-xs flex flex-col">
              <CardHeader className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 ring-1 ring-amber-200/70 flex items-center justify-center shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                    </span>
                    Expiring Within 14 Days
                  </span>
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[11px] font-bold tabular-nums">
                    {expiring14Days.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3 space-y-2 max-h-72 overflow-y-auto text-xs flex-1">
                {expiring14Days.length === 0 ? (
                  <p className="text-slate-400 text-center py-6">No active or trial subscriptions expiring in the next 14 days.</p>
                ) : (
                  expiring14Days.map((sub) => (
                    <div
                      key={sub._id}
                      className="p-2.5 rounded-lg border border-slate-200/75 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-amber-300/80 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => sub.landlordId?._id && setLocation(adminHref(`/users/${sub.landlordId._id}`))}
                          className="font-semibold text-[#0B2228] dark:text-emerald-300 hover:underline truncate block cursor-pointer"
                        >
                          {sub.landlordId?.name || "Landlord"}
                        </button>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">{sub.planName}</span>
                          <Badge variant="outline" className="text-[9.5px] uppercase px-1.5 py-0 h-4 bg-amber-50 text-amber-700 border-amber-200">
                            {String(sub.status || "").replace(/_/g, " ")}
                          </Badge>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            · {new Date(sub.expiryDate).toLocaleDateString("en-KE")}
                          </span>
                        </div>
                      </div>
                      {sub.landlordId?._id && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={extendTrialMutation.isPending}
                          onClick={() => extendTrialMutation.mutate({ landlordId: sub.landlordId._id, extraDays: 7 })}
                          className="h-7.5 px-2.5 text-[11px] font-semibold rounded-lg border-slate-200 hover:border-[#059669] hover:text-[#059669] hover:bg-emerald-50/60 shrink-0 cursor-pointer"
                          title="Extend expiry by 7 days"
                        >
                          <CalendarPlus className="w-3 h-3 mr-1" /> +7d
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Column 2: Unpaid Subscription Invoices */}
            <Card className="bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800 rounded-xl shadow-xs flex flex-col">
              <CardHeader className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#059669]/10 text-[#059669] ring-1 ring-[#059669]/25 flex items-center justify-center shrink-0">
                      <Receipt className="w-3.5 h-3.5" />
                    </span>
                    Unpaid Subscription Invoices
                  </span>
                  <Badge variant="outline" className="bg-slate-100 text-[#0B2228] border-slate-200 text-[11px] font-bold tabular-nums">
                    {unpaidInvoices.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3 space-y-2 max-h-72 overflow-y-auto text-xs flex-1">
                {unpaidInvoices.length === 0 ? (
                  <p className="text-slate-400 text-center py-6">Zero open or unpaid subscription invoices.</p>
                ) : (
                  unpaidInvoices.map((inv) => (
                    <div
                      key={inv._id}
                      className="p-2.5 rounded-lg border border-slate-200/75 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-[#059669]/40 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-[#0B2228] dark:text-white truncate">{inv.invoiceNumber}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5 tabular-nums">
                          {inv.landlordId?._id ? (
                            <button
                              type="button"
                              onClick={() => setLocation(adminHref(`/users/${inv.landlordId._id}`))}
                              className="hover:underline text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                            >
                              {inv.landlordId.name}
                            </button>
                          ) : (
                            <span>{inv.customerName || "Landlord"}</span>
                          )}{" "}
                          · <strong className="text-[#0B2228] dark:text-emerald-300">KES {Number(inv.balanceDue || inv.totalAmount || 0).toLocaleString()}</strong>
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => {
                          setSettlingInvoice(inv);
                          setSettleRef("");
                          setSettleNote("");
                        }}
                        title={`Mark ${inv.invoiceNumber} as Paid`}
                        aria-label={`Settle invoice ${inv.invoiceNumber}`}
                        className="h-7.5 w-7.5 rounded-lg border-[#059669]/35 text-[#059669] bg-emerald-50/70 hover:bg-[#059669] hover:text-white shrink-0 cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Column 3: Failed Renewal Attempts */}
            <Card className="bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800 rounded-xl shadow-xs flex flex-col">
              <CardHeader className="pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-rose-50 text-[#DC2626] ring-1 ring-rose-200/80 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-3.5 h-3.5" />
                    </span>
                    Failed Renewal Attempts
                  </span>
                  <Badge variant="outline" className="bg-rose-50 text-[#DC2626] border-rose-200 text-[11px] font-bold tabular-nums">
                    {failedRenewals.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3 space-y-2 max-h-72 overflow-y-auto text-xs flex-1">
                {failedRenewals.length === 0 ? (
                  <p className="text-slate-400 text-center py-6">No failed SaaS renewal payments recently.</p>
                ) : (
                  failedRenewals.map((t) => (
                    <div
                      key={t._id}
                      className="p-2.5 rounded-lg border border-rose-200/75 bg-rose-50/40 dark:bg-rose-950/20 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-[#0B2228] dark:text-white truncate">{t.landlordId?.name || "Landlord"}</p>
                          <span className="text-[11px] font-bold text-[#DC2626] tabular-nums shrink-0">
                            KES {Number(t.amount || 0).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-rose-700/85 dark:text-rose-300 truncate mt-0.5" title={t.failureReason || "Failed payment"}>
                          {t.failureReason || "Unable to Authorize Transaction"}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setLocation(adminHref(`/payments/${t._id}`))}
                        className="h-7.5 px-2.5 text-[11px] font-semibold rounded-lg border-rose-200 bg-white dark:bg-slate-900 text-[#0B2228] dark:text-slate-200 hover:border-rose-400 shrink-0 cursor-pointer"
                      >
                        Inspect
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Configured Subscription Plans (3x2 Modernized Pricing Tier Grid) */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0B2228] dark:text-slate-100 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#059669]/12 text-[#059669] flex items-center justify-center">
                  <Layers className="w-3.5 h-3.5" />
                </span>
                Configured Subscription Plans
                <span className="text-xs font-semibold text-slate-400 tabular-nums">({plans.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setLocation(adminHref("/subscriptions/plans/new"))}
                className="text-xs font-semibold text-[#059669] hover:text-[#047857] flex items-center gap-1 cursor-pointer"
              >
                Add tier <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {plans.map((p) => (
                <Card
                  key={p._id}
                  className={`bg-white dark:bg-slate-900 rounded-xl shadow-xs transition-all duration-200 hover:shadow-md flex flex-col justify-between ${
                    p.isPopular
                      ? "border-[#059669]/55 ring-1 ring-[#059669]/15"
                      : "border-slate-200/85 dark:border-slate-800 hover:border-[#059669]/40"
                  }`}
                >
                  <div>
                    <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2 space-y-0">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base font-bold text-[#0B2228] dark:text-white">{p.name}</CardTitle>
                          {p.isPopular && (
                            <span className="text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#059669] text-white">
                              Popular
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">code: {p.code}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10.5px] font-semibold shrink-0 rounded-full px-2.5 py-0.5 ${
                          p.isCustomUnlimited
                            ? "bg-[#0B2228] text-white border-[#0B2228]"
                            : "bg-emerald-50/80 text-[#059669] border-[#059669]/30"
                        }`}
                      >
                        {p.isCustomUnlimited ? "Unlimited Units" : `Max ${p.maxUnits} units`}
                      </Badge>
                    </CardHeader>

                    <CardContent className="space-y-3.5 text-xs pt-0">
                      {/* Structured 2x2 Billing Cycle Pricing Grid */}
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: "Monthly", value: p.pricing?.monthly },
                          { label: "Quarterly", value: p.pricing?.quarterly },
                          { label: "Semi-Annual", value: p.pricing?.semi_annual },
                          { label: "Annual", value: p.pricing?.annual }
                        ].map((cycle) => (
                          <div
                            key={cycle.label}
                            className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 rounded-lg px-2.5 py-2"
                          >
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              {cycle.label}
                            </span>
                            <span className="block text-xs font-extrabold text-[#0B2228] dark:text-white tabular-nums mt-0.5">
                              KES {Number(cycle.value || 0).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Concise Feature Highlights */}
                      {(p.features || []).length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {p.features.slice(0, 4).map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug">
                              <Check className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{feat}</span>
                            </li>
                          ))}
                          {p.features.length > 4 && (
                            <li className="text-[10.5px] text-slate-400 pl-5">
                              +{p.features.length - 4} more included features
                            </li>
                          )}
                        </ul>
                      )}
                    </CardContent>
                  </div>

                  <div className="px-6 pb-5 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setLocation(adminHref(`/subscriptions/plans/${p._id}/edit`))}
                      className="w-full h-9 text-xs font-semibold rounded-lg border-slate-200 text-[#0B2228] dark:text-slate-100 hover:border-[#059669] hover:text-[#059669] hover:bg-emerald-50/50 cursor-pointer transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 mr-1.5" /> Edit Plan
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "subscribers" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/85 dark:border-slate-800 shadow-xs">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800"
            >
              <option value="all">All Subscription Statuses</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="grace_period">Grace Period</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
              <option value="suspended">Suspended</option>
            </select>
            <select
              value={planFilter}
              onChange={(e) => { setPlanFilter(e.target.value); setPage(1); }}
              className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-800"
            >
              <option value="all">All Plans</option>
              {plans.map((p) => (
                <option key={p._id} value={p.code}>{p.name}</option>
              ))}
            </select>
          </div>

          <DataTable
            columns={columns}
            data={data?.subscriptions || []}
            isLoading={isLoading}
            pagination={data?.pagination}
            onPageChange={setPage}
            emptyMessage="No landlord subscriptions match your filters."
          />
        </div>
      )}

      {activeTab === "invoices" && (
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800 rounded-xl shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white">
              SaaS Subscription Billing Invoices
            </CardTitle>
            <CardDescription className="text-xs">
              Direct view of AfriNexTech subscription tax invoices, settlement state, and KRA eTIMS validation status.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {billingInvoices.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No subscription invoices issued yet.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[10.5px] uppercase tracking-wider text-slate-500">
                    <th className="text-left py-2.5">Invoice #</th>
                    <th className="text-left py-2.5">Landlord</th>
                    <th className="text-right py-2.5">Total</th>
                    <th className="text-left py-2.5 pl-4">Status</th>
                    <th className="text-left py-2.5">eTIMS</th>
                    <th className="text-right py-2.5">Date</th>
                    <th className="text-right py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {billingInvoices.map((inv) => {
                    const isUnpaid = ["open", "partial"].includes(inv.status);
                    return (
                      <tr key={inv._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 font-mono font-bold text-[#0B2228] dark:text-emerald-300">{inv.invoiceNumber}</td>
                        <td className="py-2.5">
                          {inv.landlordId?._id ? (
                            <button
                              type="button"
                              onClick={() => setLocation(adminHref(`/users/${inv.landlordId._id}`))}
                              className="font-semibold text-[#0B2228] dark:text-slate-100 hover:underline cursor-pointer"
                            >
                              {inv.landlordId.name}
                            </button>
                          ) : (
                            <span>{inv.customerName || "—"}</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right font-bold tabular-nums text-[#0B2228] dark:text-white">
                          {inv.currency || "KES"} {Number(inv.totalAmount || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 pl-4">
                          <Badge
                            variant="outline"
                            className={`text-[10px] uppercase ${
                              inv.status === "paid"
                                ? "bg-[#059669]/12 text-[#059669] border-[#059669]/30"
                                : isUnpaid
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {inv.status}
                          </Badge>
                        </td>
                        <td className="py-2.5">
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {String(inv.etimsStatus || "not_submitted").replace(/_/g, " ")}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right text-slate-500 tabular-nums">
                          {inv.issuedAt ? new Date(inv.issuedAt).toLocaleDateString("en-KE") : "—"}
                        </td>
                        <td className="py-2.5 text-right">
                          {isUnpaid ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSettlingInvoice(inv);
                                setSettleRef("");
                                setSettleNote("");
                              }}
                              className="h-7 px-2.5 text-[11px] rounded-lg border-[#059669]/35 text-[#059669] hover:bg-[#059669] hover:text-white cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Mark Paid
                            </Button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Settled</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Quick-Settle Unpaid Subscription Invoice Modal */}
      <Dialog open={Boolean(settlingInvoice)} onOpenChange={(open) => !open && setSettlingInvoice(null)}>
        <DialogContent className="sm:max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#0B2228] dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4.5 h-4.5 text-[#059669]" />
              Mark Subscription Invoice Paid
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Confirm manual settlement for <strong className="font-mono text-[#0B2228] dark:text-white">{settlingInvoice?.invoiceNumber}</strong> ({settlingInvoice?.landlordId?.name || "Landlord"}) —{" "}
              <strong className="tabular-nums text-[#059669]">
                KES {Number(settlingInvoice?.balanceDue || settlingInvoice?.totalAmount || 0).toLocaleString()}
              </strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">M-Pesa / Bank Receipt Reference (Optional)</Label>
              <Input
                value={settleRef}
                onChange={(e) => setSettleRef(e.target.value)}
                placeholder="e.g., SJK89A12BC or EFT-2026-0091"
                className="text-xs h-9 rounded-lg font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Audit Settlement Note</Label>
              <Input
                value={settleNote}
                onChange={(e) => setSettleNote(e.target.value)}
                placeholder="Verified bank/M-Pesa settlement confirmed by finance..."
                className="text-xs h-9 rounded-lg"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSettlingInvoice(null)}
              disabled={settleInvoiceMutation.isPending}
              className="text-xs rounded-lg cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={settleInvoiceMutation.isPending}
              onClick={() =>
                settlingInvoice &&
                settleInvoiceMutation.mutate({
                  invoiceId: settlingInvoice._id,
                  reference: settleRef.trim(),
                  note: settleNote.trim()
                })
              }
              className="bg-[#059669] hover:bg-[#047857] text-white text-xs rounded-lg cursor-pointer"
            >
              {settleInvoiceMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              Confirm Settlement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
