import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../../services/adminService";
import { adminHref } from "../../utils/msimamiziMode";
import DataTable from "../DataTable";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import {
  Search,
  Download,
  Eye,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  RotateCcw,
  Loader2,
  ArrowLeft,
  Building2,
  Award
} from "lucide-react";
import { formatKES, formatDate, formatDateTime, statusBadgeClass } from "./formatters";

const METHOD_COLORS = ["#102B4C", "#00B8B0", "#16385E", "#16A36A", "#E9A23B", "#738197"];

const DATE_RANGES = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "3m", label: "Last 3 Months" },
  { id: "12m", label: "Last 12 Months" },
  { id: "custom", label: "Custom" }
];

export default function PaymentsTab({ userId, globalSearch = "", inspectPaymentId = null }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [transactionType, setTransactionType] = useState("rent_collection"); // "rent_collection" | "subscription"
  const [range, setRange] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [showReverseForm, setShowReverseForm] = useState(false);
  const [reverseReason, setReverseReason] = useState("");

  const effectiveSearch = search || globalSearch;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-user-payments", userId, transactionType, range, startDate, endDate, effectiveSearch, statusFilter, methodFilter, propertyFilter, page],
    queryFn: () =>
      adminService.getUserPayments(userId, {
        transactionType,
        range,
        startDate: range === "custom" ? startDate : "",
        endDate: range === "custom" ? endDate : "",
        search: effectiveSearch,
        status: statusFilter,
        method: methodFilter,
        propertyId: transactionType === "rent_collection" ? propertyFilter : "all",
        page,
        limit: 15
      }),
    enabled: Boolean(userId && !inspectPaymentId)
  });

  const { data: investigation, isLoading: isInspecting } = useQuery({
    queryKey: ["admin-user-payment-inspect", userId, inspectPaymentId],
    queryFn: () => adminService.getUserPaymentInvestigation(userId, inspectPaymentId),
    enabled: Boolean(userId && inspectPaymentId)
  });

  const verifyMutation = useMutation({
    mutationFn: (gatewayTxId) => adminService.verifyPayment(gatewayTxId),
    onSuccess: (res) => {
      toast({ title: "Gateway Verification Complete", description: res?.message || "Transaction status synchronized with provider." });
      queryClient.invalidateQueries({ queryKey: ["admin-user-payments", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-payment-inspect", userId, inspectPaymentId] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Verification Failed", description: err.message })
  });

  const reverseMutation = useMutation({
    mutationFn: ({ gatewayTxId, reason }) => adminService.reversePayment(gatewayTxId, reason),
    onSuccess: () => {
      toast({ title: "Transaction Reversed", description: "Reversal recorded in immutable audit trail." });
      queryClient.invalidateQueries({ queryKey: ["admin-user-payments", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-payment-inspect", userId, inspectPaymentId] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", userId] });
      setShowReverseForm(false);
      setReverseReason("");
    },
    onError: (err) => toast({ variant: "destructive", title: "Reversal Failed", description: err.message })
  });

  // Dedicated Full-Page Transaction Investigation View
  if (inspectPaymentId) {
    const txDetail = investigation?.transaction;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLocation(adminHref(`/users/${userId}/payments`))}
            className="h-8 text-xs border-[#E1E7EF] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Payments
          </Button>
        </div>

        <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-5">
          <div className="pb-3 border-b border-[#E1E7EF] dark:border-slate-800">
            <h2 className="text-base font-bold text-[#152238] dark:text-white">Transaction Investigation</h2>
            <p className="text-xs text-[#738197]">
              Read-only financial inspection with audited gateway verification and reversal workflows.
            </p>
          </div>

          {isInspecting || !txDetail ? (
            <div className="py-12 text-center text-xs text-[#738197]">
              <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-[#00B8B0]" />
              Loading transaction record...
            </div>
          ) : (
            <div className="mt-4 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F4F6FA] dark:bg-slate-800/60 border border-[#E1E7EF] dark:border-slate-700 flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] text-[#738197] block">Transaction Amount</span>
                  <strong className="text-xl text-[#102B4C] dark:text-white">{formatKES(txDetail.amount)}</strong>
                </div>
                <div className="text-right space-y-1">
                  <Badge variant="outline" className={`text-[10.5px] uppercase ${statusBadgeClass(txDetail.status)}`}>
                    {txDetail.status}
                  </Badge>
                  <div className="text-[10.5px] text-[#738197] capitalize">
                    Recon: {String(txDetail.reconciliationStatus || "").replace(/_/g, " ")}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-[#E1E7EF] dark:border-slate-800">
                <div><span className="text-[#738197] block text-[10.5px]">Internal Transaction ID</span><strong className="font-mono break-all">{txDetail.internalTransactionId}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Payment Reference</span><strong className="font-mono break-all">{txDetail.reference}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">M-Pesa Receipt No.</span><strong className="font-mono">{txDetail.mpesaReceiptNumber || "—"}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Expected Amount</span><strong>{formatKES(txDetail.expectedAmount)}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Payer / Tenant</span><strong>{txDetail.payer?.name || "—"}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Payer Contact</span><strong>{txDetail.payer?.phone || txDetail.payer?.email || "—"}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Property / Category</span><strong>{txDetail.propertyName}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Unit</span><strong>{txDetail.unitNumber || "—"}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Payment Method</span><strong className="capitalize">{String(txDetail.method || "").replace(/_/g, " ")}</strong></div>
                <div><span className="text-[#738197] block text-[10.5px]">Payment Date</span><strong>{formatDateTime(txDetail.paymentDate)}</strong></div>
              </div>

              {txDetail.gatewayTransactionId && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={verifyMutation.isPending}
                      onClick={() => verifyMutation.mutate(txDetail.gatewayTransactionId)}
                      className="text-xs border-[#00B8B0] text-[#00B8B0] hover:bg-[#00B8B0]/10 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 mr-1.5" /> Re-Verify with Gateway
                    </Button>
                    {txDetail.status !== "reversed" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowReverseForm((v) => !v)}
                        className="text-xs border-[#DC4545]/40 text-[#DC4545] hover:bg-[#DC4545]/10 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Authorized Reversal
                      </Button>
                    )}
                  </div>

                  {showReverseForm && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 flex flex-col sm:flex-row sm:items-center gap-2">
                      <Input
                        value={reverseReason}
                        onChange={(e) => setReverseReason(e.target.value)}
                        placeholder="Mandatory audit reason for reversal..."
                        className="h-8 text-xs bg-white dark:bg-slate-800 flex-1"
                      />
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => setShowReverseForm(false)} className="h-8 text-xs cursor-pointer">
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          disabled={reverseMutation.isPending || reverseReason.trim().length < 3}
                          onClick={() => reverseMutation.mutate({ gatewayTxId: txDetail.gatewayTransactionId, reason: reverseReason.trim() })}
                          className="h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                        >
                          {reverseMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                          Confirm Reversal
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="font-bold text-[#152238] dark:text-white mb-2">Related Audit History</h4>
                {(investigation?.auditHistory || []).length === 0 ? (
                  <p className="text-[#738197]">No administrative audit entries recorded for this transaction.</p>
                ) : (
                  <div className="space-y-1.5">
                    {investigation.auditHistory.map((log) => (
                      <div key={log._id} className="p-2 rounded-lg border border-[#E1E7EF] bg-[#F4F6FA]/60">
                        <div className="flex justify-between">
                          <strong className="text-[#102B4C]">{log.action}</strong>
                          <span className="text-[10px] text-[#738197]">{formatDateTime(log.createdAt)}</span>
                        </div>
                        <p className="text-[11px] text-[#738197] mt-0.5">{log.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-6 text-center space-y-3 bg-white border-[#E1E7EF]">
        <p className="text-xs text-[#DC4545]">Failed to load financial intelligence records.</p>
        <Button size="sm" variant="outline" onClick={() => refetch()} className="text-xs cursor-pointer">
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
        </Button>
      </Card>
    );
  }

  const ov = data?.overview || {};
  const an = data?.analytics || {};
  const recon = data?.reconciliation || {};
  const isRentMode = transactionType === "rent_collection";

  const overviewCards = isRentMode
    ? [
        { label: "Rental Revenue Collected", value: formatKES(ov.rentCollectedTotal ?? ov.totalRevenueCollected ?? 0), accent: "text-[#00B8B0]" },
        { label: "Expected Monthly Rent", value: formatKES(ov.expectedRent || 0) },
        { label: "Outstanding Rent", value: formatKES(ov.outstandingRent || 0), accent: ov.outstandingRent > 0 ? "text-[#E9A23B]" : "" },
        { label: "Overdue Rent", value: formatKES(ov.overdueRent || 0), accent: ov.overdueRent > 0 ? "text-[#DC4545]" : "" },
        { label: "Paid Rent Txns", value: ov.successfulCount || 0, accent: "text-[#16A36A]" },
        { label: "Pending Rent Txns", value: ov.pendingCount || 0, accent: ov.pendingCount > 0 ? "text-[#E9A23B]" : "" },
        { label: "Failed Rent Txns", value: ov.failedCount || 0, accent: ov.failedCount > 0 ? "text-[#DC4545]" : "" },
        { label: "Reversed Rent Txns", value: ov.reversedCount || 0, accent: "text-[#738197]" }
      ]
    : [
        { label: "Total Subscription Paid", value: formatKES(ov.subscriptionPaidTotal ?? ov.totalRevenueCollected ?? 0), accent: "text-[#00B8B0]" },
        { label: "Successful SaaS Txns", value: ov.successfulCount || 0, accent: "text-[#16A36A]" },
        { label: "Pending SaaS Txns", value: ov.pendingCount || 0, accent: ov.pendingCount > 0 ? "text-[#E9A23B]" : "" },
        { label: "Failed SaaS Txns", value: ov.failedCount || 0, accent: ov.failedCount > 0 ? "text-[#DC4545]" : "" }
      ];

  const columns = isRentMode
    ? [
        {
          key: "reference",
          label: "Reference",
          render: (r) => (
            <div>
              <p className="font-semibold text-[#152238] dark:text-white">{r.reference}</p>
              <p className="text-[10px] text-[#738197] font-mono">{r.internalTransactionId}</p>
            </div>
          )
        },
        {
          key: "mpesaReference",
          label: "M-Pesa Ref",
          render: (r) => <span className="font-mono text-[11px] text-[#102B4C] dark:text-slate-200">{r.mpesaReference || "—"}</span>
        },
        {
          key: "payerName",
          label: "Tenant / Payer",
          render: (r) => <p className="font-medium text-[#152238] dark:text-white">{r.payerName}</p>
        },
        {
          key: "propertyName",
          label: "Property / Unit",
          render: (r) => (
            <div>
              <p className="font-medium text-[#152238] dark:text-white">{r.propertyName}</p>
              <p className="text-[10.5px] text-[#738197]">Unit {r.unitNumber}</p>
            </div>
          )
        },
        {
          key: "method",
          label: "Method",
          render: (r) => <span className="capitalize text-[#738197]">{String(r.method || "").replace(/_/g, " ")}</span>
        },
        {
          key: "amount",
          label: "Amount",
          align: "right",
          render: (r) => <strong className="text-[#152238] dark:text-white">{formatKES(r.amount)}</strong>
        },
        {
          key: "date",
          label: "Date",
          render: (r) => <span className="text-[#738197] whitespace-nowrap">{formatDate(r.date)}</span>
        },
        {
          key: "status",
          label: "Status",
          render: (r) => (
            <Badge variant="outline" className={`text-[10px] uppercase ${statusBadgeClass(r.status)}`}>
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
              onClick={() => setLocation(adminHref(`/users/${userId}/payments/${r._id}`))}
              title="Inspect Transaction"
              aria-label={`Inspect ${r.reference}`}
              className="h-8 w-8 p-0 cursor-pointer rounded-lg text-[#0d2240] dark:text-[#00d4c8] hover:bg-[#00a99d]/10 hover:text-[#00a99d]"
            >
              <Eye className="w-4 h-4" />
            </Button>
          )
        }
      ]
    : [
        {
          key: "reference",
          label: "SaaS Reference",
          render: (r) => (
            <div>
              <p className="font-semibold text-[#152238] dark:text-white">{r.reference}</p>
              <p className="text-[10px] text-[#738197] font-mono">{r.internalTransactionId}</p>
            </div>
          )
        },
        {
          key: "category",
          label: "Plan / Category",
          render: (r) => (
            <Badge variant="outline" className="text-[10px] capitalize bg-[#E7F7F4] text-[#168F83] border-[#168F83]/25">
              {String(r.category || "subscription").replace(/_/g, " ")}
            </Badge>
          )
        },
        {
          key: "method",
          label: "Gateway / Method",
          render: (r) => <span className="capitalize text-[#738197]">{String(r.method || "").replace(/_/g, " ")}</span>
        },
        {
          key: "amount",
          label: "Amount",
          align: "right",
          render: (r) => <strong className="text-[#152238] dark:text-white">{formatKES(r.amount)}</strong>
        },
        {
          key: "date",
          label: "Date",
          render: (r) => <span className="text-[#738197] whitespace-nowrap">{formatDate(r.date)}</span>
        },
        {
          key: "status",
          label: "Status",
          render: (r) => (
            <Badge variant="outline" className={`text-[10px] uppercase ${statusBadgeClass(r.status)}`}>
              {r.status}
            </Badge>
          )
        },
        {
          key: "reconciliationStatus",
          label: "Reconciliation",
          render: (r) => (
            <Badge variant="outline" className={`text-[10px] capitalize ${statusBadgeClass(r.reconciliationStatus)}`}>
              {String(r.reconciliationStatus || "pending").replace(/_/g, " ")}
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
              onClick={() => setLocation(adminHref(`/users/${userId}/payments/${r._id}`))}
              title="Inspect Transaction"
              aria-label={`Inspect ${r.reference}`}
              className="h-8 w-8 p-0 cursor-pointer rounded-lg text-[#0d2240] dark:text-[#00d4c8] hover:bg-[#00a99d]/10 hover:text-[#00a99d]"
            >
              <Eye className="w-4 h-4" />
            </Button>
          )
        }
      ];

  return (
    <div className="space-y-4">
      {/* Strict Separation Horizontal Switcher + Date Range Strip */}
      <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => { setTransactionType("rent_collection"); setPage(1); }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                transactionType === "rent_collection"
                  ? "bg-[#102B4C] text-white shadow-2xs"
                  : "bg-[#F4F6FA] text-[#738197] hover:text-[#152238]"
              }`}
            >
              <Building2 className={`w-3.5 h-3.5 ${transactionType === "rent_collection" ? "text-[#00B8B0]" : ""}`} />
              Rental Collections ({ov.rentCount ?? 0})
            </button>
            <button
              type="button"
              onClick={() => { setTransactionType("subscription"); setPropertyFilter("all"); setPage(1); }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                transactionType === "subscription"
                  ? "bg-[#102B4C] text-white shadow-2xs"
                  : "bg-[#F4F6FA] text-[#738197] hover:text-[#152238]"
              }`}
            >
              <Award className={`w-3.5 h-3.5 ${transactionType === "subscription" ? "text-[#00B8B0]" : ""}`} />
              Subscription Payments ({ov.subscriptionCount ?? 0})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_RANGES.map((dr) => (
              <button
                key={dr.id}
                type="button"
                onClick={() => { setRange(dr.id); setPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                  range === dr.id
                    ? "bg-[#00a99d] text-white"
                    : "bg-[#F4F6FA] text-[#738197] hover:text-[#152238]"
                }`}
              >
                {dr.label}
              </button>
            ))}
            {range === "custom" && (
              <div className="flex items-center gap-1.5 text-xs ml-1">
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-7.5 text-xs w-32" />
                <span className="text-[#738197]">to</span>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-7.5 text-xs w-32" />
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Scoped Overview Cards */}
      <div className={`grid grid-cols-2 ${isRentMode ? "sm:grid-cols-4" : "sm:grid-cols-4"} gap-3`}>
        {overviewCards.map((c) => (
          <Card key={c.label} className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-3.5">
            <span className="text-[11px] text-[#738197] block">{c.label}</span>
            <strong className={`text-base sm:text-lg font-bold ${c.accent || "text-[#152238] dark:text-white"}`}>{c.value}</strong>
          </Card>
        ))}
      </div>

      {/* Horizontal Filter Bar */}
      <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-52">
              <Search className="w-3.5 h-3.5 text-[#738197] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder={isRentMode ? "Search rent ref, M-Pesa code, tenant..." : "Search MFSUB reference, gateway ID..."}
                className="h-8.5 pl-8 text-xs border-[#E1E7EF]"
              />
            </div>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-8.5 px-2.5 rounded-md border border-[#E1E7EF] bg-white text-xs">
              <option value="all">All Statuses</option>
              <option value="paid">Successful / Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="reversed">Reversed / Refunded</option>
            </select>
            <select value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }} className="h-8.5 px-2.5 rounded-md border border-[#E1E7EF] bg-white text-xs">
              <option value="all">All Methods</option>
              {(data?.filters?.methods || []).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            {isRentMode && (
              <select value={propertyFilter} onChange={(e) => { setPropertyFilter(e.target.value); setPage(1); }} className="h-8.5 px-2.5 rounded-md border border-[#E1E7EF] bg-white text-xs">
                <option value="all">All Properties</option>
                {(data?.filters?.properties || []).map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            )}
          </div>
          <Button
            size="sm"
            onClick={() =>
              adminService.exportUserPaymentsCsv(userId, {
                transactionType,
                range,
                startDate: range === "custom" ? startDate : "",
                endDate: range === "custom" ? endDate : "",
                search: effectiveSearch,
                status: statusFilter,
                method: methodFilter,
                propertyId: isRentMode ? propertyFilter : "all"
              })
            }
            className="h-8.5 text-xs bg-[#102B4C] hover:bg-[#16385E] text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        emptyMessage={isRentMode ? "No rental collection transactions found." : "No SaaS subscription payment transactions found."}
        pagination={data?.pagination}
        onPageChange={setPage}
      />

      {isRentMode && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">Monthly Rental Collections Trend</CardTitle>
              <p className="text-[11px] text-[#738197]">Confirmed collections vs failed attempts (KES)</p>
            </CardHeader>
            <CardContent style={{ height: 220 }}>
              {(an.monthlyRevenueTrend || []).every((m) => m.collected === 0 && m.failed === 0) ? (
                <div className="h-full flex items-center justify-center text-xs text-[#738197]">No rental revenue recorded in this period.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={an.monthlyRevenueTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E1E7EF" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#738197" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#738197" }} />
                    <Tooltip formatter={(v) => formatKES(v)} />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="collected" name="Collected (KES)" fill="#00B8B0" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="failed" name="Failed (KES)" fill="#DC4545" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">Reconciliation &amp; Discrepancy Monitor</CardTitle>
              <p className="text-[11px] text-[#738197]">M-Pesa reference integrity &amp; method share</p>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-4 gap-2">
                <div className="p-2 rounded-lg bg-[#F4F6FA]"><span className="text-[10px] text-[#738197] block">Reconciled</span><strong className="text-[#16A36A]">{recon.reconciledCount || 0}</strong></div>
                <div className="p-2 rounded-lg bg-[#F4F6FA]"><span className="text-[10px] text-[#738197] block">Pending</span><strong className="text-[#E9A23B]">{recon.pendingCount || 0}</strong></div>
                <div className="p-2 rounded-lg bg-[#F4F6FA]"><span className="text-[10px] text-[#738197] block">Unmatched</span><strong className="text-[#DC4545]">{recon.unmatchedCount || 0}</strong></div>
                <div className="p-2 rounded-lg bg-[#F4F6FA]"><span className="text-[10px] text-[#738197] block">Mismatches</span><strong className="text-[#DC4545]">{recon.mismatchCount || 0}</strong></div>
              </div>
              {(recon.duplicateRefs || []).length > 0 ? (
                <div className="p-2.5 rounded-lg bg-[#DC4545]/10 border border-[#DC4545]/25 text-[#DC4545] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Duplicate M-Pesa Reference Warning:</strong>{" "}
                    {recon.duplicateRefs.map((d) => `${d.reference} (${d.count}x)`).join(", ")}
                  </div>
                </div>
              ) : (recon.flaggedRecords || []).length === 0 ? (
                <div className="flex items-center gap-2 text-[#16A36A] text-xs pt-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>No unmatched transactions, amount mismatches, or duplicate M-Pesa references detected.</span>
                </div>
              ) : null}
              {(an.methodDistribution || []).length > 0 && (
                <div style={{ height: 110 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={an.methodDistribution} dataKey="amount" nameKey="method" innerRadius={25} outerRadius={44}>
                        {an.methodDistribution.map((_, idx) => (
                          <Cell key={idx} fill={METHOD_COLORS[idx % METHOD_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => formatKES(v)} />
                      <Legend wrapperStyle={{ fontSize: "10px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
