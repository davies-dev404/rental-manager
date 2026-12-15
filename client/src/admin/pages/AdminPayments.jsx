import React, { useState, useEffect, useMemo } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import DataTable from "../components/DataTable";
import StatCard from "../components/StatCard";
import ConfirmDialog from "../components/ConfirmDialog";
import ReconciliationOverviewTab from "../components/payments/ReconciliationOverviewTab";
import CallbacksTab from "../components/payments/CallbacksTab";
import EtimsMonitoringTab from "../components/payments/EtimsMonitoringTab";
import {
  getReconBadgeMeta,
  ReversePaymentModal,
  RequeuePaymentModal,
  UpdatePaymentModal,
  TransactionDetailModal
} from "../components/payments/PaymentActionModals";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Download,
  Eye,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building2,
  ShieldCheck,
  Scale,
  Webhook,
  ReceiptText,
  RotateCcw,
  RefreshCw,
  PencilLine,
  CheckSquare,
  X
} from "lucide-react";

function getInitialPropertyFilter() {
  if (typeof window === "undefined") return "all";
  const params = new URLSearchParams(window.location.search);
  return params.get("propertyId") || "all";
}

function getInitialTab() {
  if (typeof window === "undefined") return "transactions";
  const params = new URLSearchParams(window.location.search);
  return params.get("tab") || "transactions";
}

const RECON_QUICK_TABS = [
  { id: "all", label: "All Transactions" },
  { id: "matched", label: "Matched" },
  { id: "unreconciled", label: "Unreconciled" },
  { id: "failed", label: "Failed" },
  { id: "reversed", label: "Reversed" }
];

export default function AdminPayments() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [quickFilter, setQuickFilter] = useState("all");
  const [propertyId, setPropertyId] = useState(getInitialPropertyFilter);
  const [search, setSearch] = useState("");
  const [environment, setEnvironment] = useState("production");
  const [provider, setProvider] = useState("all");
  const [category, setCategory] = useState("all");
  const [reconciliationStatus, setReconciliationStatus] = useState("all");
  const [status, setStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  // Row selection & modals state
  const [selectedIds, setSelectedIds] = useState([]);
  const [inspectTxn, setInspectTxn] = useState(null);
  const [reverseTxn, setReverseTxn] = useState(null);
  const [requeueTxn, setRequeueTxn] = useState(null);
  const [updateTxn, setUpdateTxn] = useState(null);
  const [bulkReverseOpen, setBulkReverseOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    setActiveTab(params.get("tab") || "transactions");
  }, [searchString]);

  useEffect(() => {
    const p = getInitialPropertyFilter();
    if (p && p !== propertyId) {
      setPropertyId(p);
    }
  }, []);

  const handleQuickFilterChange = (tabId) => {
    setQuickFilter(tabId);
    setPage(1);
    setSelectedIds([]);
    if (tabId === "all") {
      setStatus("all");
      setReconciliationStatus("all");
    } else if (tabId === "matched") {
      setStatus("paid");
      setReconciliationStatus("reconciled");
    } else if (tabId === "unreconciled") {
      setStatus("all");
      setReconciliationStatus("unreconciled");
    } else if (tabId === "failed") {
      setStatus("failed");
      setReconciliationStatus("all");
    } else if (tabId === "reversed") {
      setStatus("reversed");
      setReconciliationStatus("all");
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments", propertyId, search, environment, provider, category, reconciliationStatus, status, startDate, endDate, page],
    queryFn: () =>
      adminService.getPayments({
        propertyId,
        search,
        environment,
        provider,
        category,
        reconciliationStatus,
        status,
        startDate,
        endDate,
        page,
        limit: 20
      }),
    enabled: activeTab === "transactions"
  });

  const bulkMutation = useMutation({
    mutationFn: (payload) => adminService.bulkPaymentAction(payload),
    onSuccess: (res) => {
      toast({
        title: "Bulk Action Complete",
        description: `${res.succeeded}/${res.requested} transaction(s) processed (${res.action}).`
      });
      setSelectedIds([]);
      setBulkReverseOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-reconciliation-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-reconciliation-callbacks"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Bulk Action Failed", description: err.message })
  });

  const summary = data?.summary || {};
  const properties = data?.properties || [];
  const items = data?.items || [];
  const selectedPropObj = properties.find((pr) => String(pr._id) === String(propertyId));

  const selectableIds = useMemo(
    () => items.filter((t) => !t.isWorkspacePayment).map((t) => String(t._id)),
    [items]
  );

  const allOnPageSelected =
    selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !selectableIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...selectableIds])));
    }
  };

  const toggleRow = (id) => {
    const sid = String(id);
    setSelectedIds((prev) => (prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]));
  };

  const columns = [
    {
      key: "select",
      label: (
        <input
          type="checkbox"
          checked={allOnPageSelected}
          onChange={toggleSelectAll}
          disabled={selectableIds.length === 0}
          aria-label="Select all gateway transactions on page"
          className="w-3.5 h-3.5 accent-[#059669] rounded cursor-pointer"
        />
      ),
      className: "w-10",
      render: (t) =>
        t.isWorkspacePayment ? (
          <span className="text-slate-300" title="Workspace ledger entry">—</span>
        ) : (
          <input
            type="checkbox"
            checked={selectedIds.includes(String(t._id))}
            onChange={() => toggleRow(t._id)}
            aria-label={`Select transaction ${t.accountReference || t.internalTransactionId}`}
            className="w-3.5 h-3.5 accent-[#059669] rounded cursor-pointer"
          />
        )
    },
    {
      key: "property",
      label: "Property / Stream",
      render: (t) => (
        <div className="min-w-40">
          <p className="font-semibold text-[#0B2228] dark:text-white flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span className="truncate">
              {t.propertyName || (t.paymentCategory === "subscription" ? "Platform Subscription" : "Property Payment")}
            </span>
          </p>
          <p className="text-[10.5px] text-slate-500 truncate">
            {t.unitNumber ? `Unit ${t.unitNumber} · ` : ""}
            {t.landlordId?.name ? `${t.landlordId.name} · ` : ""}ODPP Masked
          </p>
        </div>
      )
    },
    {
      key: "ref",
      label: "Reference & Receipt",
      render: (t) => (
        <div className="font-mono min-w-36">
          <button
            type="button"
            onClick={() => setLocation(adminHref(`/payments/${t._id}`))}
            className="font-bold text-[#0B2228] dark:text-emerald-300 hover:underline text-left cursor-pointer block"
          >
            {t.accountReference || t.internalTransactionId}
          </button>
          <p className="text-[10.5px] text-slate-500 truncate">
            {t.providerReference || t.internalTransactionId}
          </p>
        </div>
      )
    },
    {
      key: "method",
      label: "Gateway / Channel",
      render: (t) => (
        <div>
          <p className="capitalize font-semibold text-slate-800 dark:text-slate-200">
            {String(t.provider || "").replace(/_/g, " ")}
          </p>
          <p className="text-[10.5px] text-slate-500">{t.paymentMethodDetail || t.paymentChannel}</p>
        </div>
      )
    },
    {
      key: "amount",
      label: "Amount (KES)",
      align: "right",
      render: (t) => (
        <span className="font-extrabold tabular-nums text-[#0B2228] dark:text-emerald-300 whitespace-nowrap">
          {t.currency || "KES"} {Number(t.amountPaid || t.amount || 0).toLocaleString()}
        </span>
      )
    },
    {
      key: "reconStatus",
      label: "Recon Status",
      render: (t) => {
        const badge = getReconBadgeMeta(t);
        return (
          <div className="space-y-0.5">
            <Badge variant="outline" className={`text-[10px] font-bold uppercase ${badge.className}`}>
              {badge.label}
            </Badge>
            {t.status && String(t.status).toLowerCase() !== badge.label.toLowerCase() && (
              <p className="text-[10px] text-slate-400 uppercase">{t.status}</p>
            )}
          </div>
        );
      }
    },
    {
      key: "createdAt",
      label: "Timestamp",
      render: (t) => (
        <span className="text-slate-500 tabular-nums whitespace-nowrap">
          {t.createdAt ? new Date(t.createdAt).toLocaleString("en-KE") : "—"}
        </span>
      )
    },
    {
      key: "actions",
      label: "Operational Actions",
      align: "right",
      render: (t) =>
        t.isWorkspacePayment ? (
          <div className="flex items-center justify-end gap-1.5">
            <Badge variant="outline" className="text-[10px] text-slate-500 bg-slate-50">
              Verified Ledger
            </Badge>
            <Button
              size="icon"
              variant="outline"
              onClick={() => setLocation(adminHref(`/payments/${t._id}`))}
              title="Inspect Ledger Entry"
              className="h-7.5 w-7.5 p-0 cursor-pointer rounded-lg text-slate-600"
            >
              <Eye className="w-3.5 h-3.5" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-1.5 flex-nowrap">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReverseTxn(t)}
              title="Reverse / refund erroneous or duplicate settlement"
              className="h-7.5 px-2 text-[11px] font-semibold rounded-lg border-[#DC2626]/45 text-[#DC2626] hover:bg-red-50 hover:border-[#DC2626] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 mr-1" /> Reverse
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRequeueTxn(t)}
              title="Requeue failed webhook, STK callback, or ledger sync"
              className="h-7.5 px-2 text-[11px] font-semibold rounded-lg border-amber-300 bg-amber-50/70 text-amber-800 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3 mr-1" /> Requeue
            </Button>
            <Button
              size="sm"
              onClick={() => setUpdateTxn(t)}
              title="Edit receipt code, reassign invoice/landlord, or override status"
              className="h-7.5 px-2.5 text-[11px] font-semibold rounded-lg bg-[#059669] hover:bg-[#047857] text-white cursor-pointer whitespace-nowrap"
            >
              <PencilLine className="w-3 h-3 mr-1" /> Update Payment
            </Button>
            <Button
              size="icon"
              variant="outline"
              onClick={() => setLocation(adminHref(`/payments/${t._id}`))}
              title="Inspect Transaction Details"
              aria-label={`Inspect ${t.accountReference || t.internalTransactionId}`}
              className="h-7.5 w-7.5 p-0 cursor-pointer rounded-lg text-[#0B2228] dark:text-emerald-300 border-slate-200 hover:bg-slate-100"
            >
              <Eye className="w-3.5 h-3.5" />
            </Button>
          </div>
        )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B2228] dark:text-white tracking-tight">
            Financial Reconciliation &amp; Monitoring
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            Strict separation between Landlord Rent Collections &amp; AfriNexTech SaaS Revenue. Tenant identities masked per Kenya ODPP Act.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => adminService.exportReport("reconciliation", "xlsx", { startDate, endDate })}
            className="h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer bg-white dark:bg-slate-900"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> Excel Recon
          </Button>
          <Button
            size="sm"
            onClick={() => adminService.exportPaymentsCsv({ propertyId, environment, provider, category, reconciliationStatus, status, startDate, endDate, search })}
            className="h-9 px-3.5 rounded-lg bg-[#0B2228] hover:bg-[#13353E] text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Main Module Navigation Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-1.5 overflow-x-auto shadow-xs">
        <nav className="flex items-center gap-1 min-w-max">
          {[
            { id: "transactions", label: "Transactions & Reconciliation", icon: CreditCard },
            { id: "reconciliation", label: "Financial Control & Separation", icon: Scale },
            { id: "callbacks", label: "M-Pesa & Gateway Callbacks", icon: Webhook },
            { id: "etims", label: "KRA eTIMS Monitoring", icon: ReceiptText }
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

      {activeTab === "reconciliation" && (
        <ReconciliationOverviewTab environment={environment} provider={provider} startDate={startDate} endDate={endDate} />
      )}
      {activeTab === "callbacks" && <CallbacksTab environment={environment} />}
      {activeTab === "etims" && <EtimsMonitoringTab />}

      {activeTab === "transactions" && (
        <>
          {/* Selected Property Total Banner or Per-Property Total Paid Cards */}
          {selectedPropObj ? (
            <div className="bg-[#0B2228] text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">Selected Property Summary</p>
                <h2 className="text-base font-bold mt-0.5 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  {selectedPropObj.name}
                  {selectedPropObj.location ? <span className="text-xs font-normal text-slate-300">({selectedPropObj.location})</span> : ""}
                </h2>
                <p className="text-xs text-slate-300">Landlord: {selectedPropObj.landlordName}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[11px] text-slate-300">Total Paid for Property</p>
                  <p className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                    KES {Number(selectedPropObj.totalPaid || summary.paidVolume || 0).toLocaleString()}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setPropertyId("all"); setPage(1); }}
                  className="text-xs text-[#0B2228] bg-white hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Show All Properties
                </Button>
              </div>
            </div>
          ) : properties.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Select a Property to Inspect Total Paid &amp; ODPP-Protected Payment Records
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {properties.map((pr) => (
                  <button
                    key={pr._id}
                    type="button"
                    onClick={() => { setPropertyId(pr._id); setPage(1); }}
                    className="text-left bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 hover:border-[#059669] rounded-xl p-3.5 shadow-2xs transition cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-[#0B2228] dark:text-white truncate flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                          {pr.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5 tabular-nums">
                          {pr.landlordName} · {pr.paymentCount || 0} {pr.paymentCount === 1 ? "record" : "records"}
                        </p>
                      </div>
                    </div>
                    <p className="text-base font-extrabold text-[#0B2228] dark:text-emerald-300 mt-2 tabular-nums">
                      KES {Number(pr.totalPaid || 0).toLocaleString()}
                    </p>
                    <p className="text-[10px] text-[#059669] font-semibold uppercase tracking-wide">Total Paid</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              title={selectedPropObj ? `${selectedPropObj.name} Total Paid` : "Total Settled Volume (KES)"}
              value={`KES ${Number(summary.paidVolume || 0).toLocaleString()}`}
              icon={CreditCard}
              accent="emerald"
            />
            <StatCard title="Matched / Settled" value={summary.paidCount || 0} icon={CheckCircle2} accent="emerald" />
            <StatCard title="Pending / Unreconciled" value={summary.pendingCount || 0} icon={Clock} accent="amber" />
            <StatCard title="Failed / Reversed" value={(summary.failedCount || 0) + (summary.refundedOrReversedCount || 0)} icon={AlertCircle} accent="rose" />
          </div>

          {/* Rapid Reconciliation Status Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-xl p-1 shadow-2xs">
              {RECON_QUICK_TABS.map((tab) => {
                const active = quickFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleQuickFilterChange(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${active
                        ? "bg-[#059669] text-white shadow-2xs"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="text-[11px] text-slate-500">
              Select gateway rows to run bulk <strong>Requeue</strong>, <strong>Match</strong>, or <strong>Reverse</strong> actions.
            </span>
          </div>

          {/* Bulk Action Toolbar */}
          {selectedIds.length > 0 && (
            <div className="bg-[#0B2228] text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <CheckSquare className="w-4 h-4 text-emerald-400" />
                <span className="tabular-nums">{selectedIds.length} transaction(s) selected</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={bulkMutation.isPending}
                  onClick={() =>
                    bulkMutation.mutate({
                      action: "requeue",
                      transactionIds: selectedIds,
                      reason: "Bulk webhook/ledger requeue from Financial Recon"
                    })
                  }
                  className="h-8 px-3 text-xs font-semibold rounded-lg bg-amber-500/20 border-amber-400/50 text-amber-200 hover:bg-amber-500/30 hover:text-white cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Bulk Requeue
                </Button>
                <Button
                  size="sm"
                  disabled={bulkMutation.isPending}
                  onClick={() =>
                    bulkMutation.mutate({
                      action: "mark_reconciled",
                      transactionIds: selectedIds,
                      reason: "Bulk matched/reconciled by Finance Admin"
                    })
                  }
                  className="h-8 px-3 text-xs font-semibold rounded-lg bg-[#059669] hover:bg-[#047857] text-white cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Bulk Mark Matched
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={bulkMutation.isPending}
                  onClick={() => setBulkReverseOpen(true)}
                  className="h-8 px-3 text-xs font-semibold rounded-lg bg-red-500/15 border-red-400/60 text-red-200 hover:bg-[#DC2626] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Bulk Reverse
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setSelectedIds([])}
                  title="Clear selection"
                  className="h-8 w-8 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Detailed Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-2 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/85 dark:border-slate-800 shadow-xs">
            <select
              value={propertyId}
              onChange={(e) => { setPropertyId(e.target.value); setPage(1); }}
              className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-xs bg-white dark:bg-slate-800 font-medium"
            >
              <option value="all">All Properties</option>
              {properties.map((pr) => (
                <option key={pr._id} value={pr._id}>{pr.name}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search ref / receipt..." className="pl-8 h-8.5 text-xs rounded-lg" />
            </div>
            <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Streams</option>
              <option value="saas">SaaS Subscriptions Only</option>
              <option value="rental">Landlord Rent Collections</option>
            </select>
            <select value={environment} onChange={(e) => { setEnvironment(e.target.value); setPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-xs bg-white dark:bg-slate-800">
              <option value="production">Production Ledger</option>
              <option value="sandbox">Sandbox Tests</option>
              <option value="all">All Environments</option>
            </select>
            <select value={provider} onChange={(e) => { setProvider(e.target.value); setPage(1); }} className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-xs bg-white dark:bg-slate-800">
              <option value="all">All Gateways</option>
              <option value="pesapal">Pesapal</option>
              <option value="intasend">IntaSend</option>
              <option value="mpesa_c2b">M-Pesa Paybill C2B</option>
              <option value="pesaflow">Pesaflow</option>
            </select>
            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value); setQuickFilter("all"); setPage(1); }}
              className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-xs bg-white dark:bg-slate-800"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Settled (Paid)</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="reversed">Reversed / Refunded</option>
            </select>
            <select
              value={reconciliationStatus}
              onChange={(e) => { setReconciliationStatus(e.target.value); setQuickFilter("all"); setPage(1); }}
              className="h-8.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-xs bg-white dark:bg-slate-800"
            >
              <option value="all">Recon: All</option>
              <option value="reconciled">Matched (Reconciled)</option>
              <option value="unreconciled">Unreconciled</option>
              <option value="amount_mismatch">Amount Mismatch</option>
              <option value="unmatched">Unmatched</option>
              <option value="reversed">Reversed</option>
            </select>
            <Input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} className="h-8.5 text-xs rounded-lg" />
            <Input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} className="h-8.5 text-xs rounded-lg" />
          </div>

          <DataTable
            columns={columns}
            data={items}
            isLoading={isLoading}
            pagination={data?.pagination}
            onPageChange={(p) => { setPage(p); setSelectedIds([]); }}
            emptyMessage="No transactions found for the selected reconciliation filters."
          />
        </>
      )}

      {/* Inspection Detail Modal + 3 Operational Action Modals */}
      <TransactionDetailModal
        transaction={inspectTxn}
        open={Boolean(inspectTxn)}
        onOpenChange={(open) => !open && setInspectTxn(null)}
        onOpenReverse={(txn) => { setInspectTxn(null); setReverseTxn(txn); }}
        onOpenRequeue={(txn) => { setInspectTxn(null); setRequeueTxn(txn); }}
        onOpenUpdate={(txn) => { setInspectTxn(null); setUpdateTxn(txn); }}
        onOpenFullPage={(txn) => { setInspectTxn(null); setLocation(adminHref(`/payments/${txn._id}`)); }}
      />

      <ReversePaymentModal
        transaction={reverseTxn}
        open={Boolean(reverseTxn)}
        onOpenChange={(open) => !open && setReverseTxn(null)}
      />

      <RequeuePaymentModal
        transaction={requeueTxn}
        open={Boolean(requeueTxn)}
        onOpenChange={(open) => !open && setRequeueTxn(null)}
      />

      <UpdatePaymentModal
        transaction={updateTxn}
        open={Boolean(updateTxn)}
        onOpenChange={(open) => !open && setUpdateTxn(null)}
      />

      <ConfirmDialog
        open={bulkReverseOpen}
        onOpenChange={setBulkReverseOpen}
        title={`Bulk Reverse ${selectedIds.length} Transaction(s)`}
        description="This will reverse all selected gateway transactions, reopen their linked invoices, and record immutable audit entries."
        confirmLabel="Confirm Bulk Reversal"
        confirmVariant="destructive"
        requireReason
        reasonLabel="Bulk Reversal Audit Reason"
        reasonPlaceholder="Explain why these transactions are being reversed..."
        isPending={bulkMutation.isPending}
        onConfirm={(reason) =>
          bulkMutation.mutate({
            action: "reverse",
            transactionIds: selectedIds,
            reason
          })
        }
      />
    </div>
  );
}
