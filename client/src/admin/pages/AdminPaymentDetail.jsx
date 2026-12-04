import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import {
  getReconBadgeMeta,
  ReversePaymentModal,
  RequeuePaymentModal,
  UpdatePaymentModal
} from "../components/payments/PaymentActionModals";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CreditCard, RotateCcw, RefreshCw, PencilLine, ShieldCheck } from "lucide-react";

export default function AdminPaymentDetail({ id }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [reverseOpen, setReverseOpen] = useState(false);
  const [requeueOpen, setRequeueOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);

  const { data: detail, isLoading } = useQuery({
    queryKey: ["admin-payment-detail", id],
    queryFn: () => adminService.getPaymentDetail(id),
    enabled: Boolean(id)
  });

  const verifyMutation = useMutation({
    mutationFn: () => adminService.verifyPayment(id),
    onSuccess: (res) => {
      toast({ title: "Gateway Verification Checked", description: `Status: ${res?.transaction?.status}` });
      queryClient.invalidateQueries({ queryKey: ["admin-payment-detail", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Verification Error", description: err.message })
  });

  if (isLoading) {
    return <p className="text-xs text-slate-500 py-8 text-center">Loading transaction telemetry...</p>;
  }

  const txn = detail?.transaction;
  if (!txn) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => setLocation(adminHref("/payments"))} className="text-xs rounded-lg cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Financial Recon
        </Button>
        <p className="text-sm text-[#DC2626]">Transaction record not found.</p>
      </div>
    );
  }

  const badge = getReconBadgeMeta(txn);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setLocation(adminHref("/payments"))} className="h-8 text-xs rounded-lg cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Financial Recon
          </Button>
          <div>
            <h1 className="text-xl font-bold font-mono text-[#0B2228] dark:text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#059669]" />
              {txn.internalTransactionId}
            </h1>
            <p className="text-xs text-slate-500">
              Account Ref: <span className="font-mono">{txn.accountReference}</span> · Provider Receipt:{" "}
              <span className="font-mono">{txn.providerReference || "—"}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge variant="outline" className={`text-xs font-bold uppercase ${badge.className}`}>
            {badge.label}
          </Badge>
          <Badge variant="outline" className="text-xs uppercase">{txn.status}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Amount</span>
            <strong className="text-lg font-extrabold text-[#0B2228] dark:text-white tabular-nums">
              {txn.currency || "KES"} {Number(txn.amountPaid || txn.amount || 0).toLocaleString()}
            </strong>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Provider / Channel</span>
            <strong className="capitalize text-sm font-bold text-[#0B2228] dark:text-white">
              {txn.provider} ({txn.paymentChannel})
            </strong>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Environment</span>
            <strong className="uppercase text-sm font-bold text-[#0B2228] dark:text-white">{txn.gatewayEnvironment}</strong>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardContent className="p-3.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Account Holder (ODPP)</span>
            <strong className="text-sm font-bold text-[#0B2228] dark:text-white truncate block">
              {txn.customerName || txn.landlordId?.name || "ODPP Protected"}
            </strong>
          </CardContent>
        </Card>
      </div>

      {/* Explicit Operational Payment Actions */}
      <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white">
            Operational Reconciliation Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReverseOpen(true)}
              className="h-9 px-3.5 text-xs font-semibold rounded-lg border-[#DC2626]/45 text-[#DC2626] hover:bg-red-50 hover:border-[#DC2626] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reverse
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setRequeueOpen(true)}
              className="h-9 px-3.5 text-xs font-semibold rounded-lg border-amber-300 bg-amber-50/70 text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Requeue
            </Button>

            <Button
              size="sm"
              onClick={() => setUpdateOpen(true)}
              className="h-9 px-3.5 text-xs font-semibold rounded-lg bg-[#059669] hover:bg-[#047857] text-white cursor-pointer"
            >
              <PencilLine className="w-3.5 h-3.5 mr-1.5" /> Update Payment
            </Button>

            {txn.status === "pending" && (
              <Button
                size="sm"
                variant="outline"
                disabled={verifyMutation.isPending}
                onClick={() => verifyMutation.mutate()}
                className="h-9 px-3.5 text-xs font-semibold rounded-lg cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-[#059669]" /> Pull Gateway Verification
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {detail.invoice && (
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white">
              Linked Invoice <span className="font-mono text-[#059669]">#{detail.invoice.invoiceNumber}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-600 tabular-nums">
            Status: <strong className="uppercase">{detail.invoice.status}</strong> · Total: KES {Number(detail.invoice.totalAmount || 0).toLocaleString()} · Paid: KES {Number(detail.invoice.amountPaid || 0).toLocaleString()} · Balance: KES {Number(detail.invoice.balanceDue || 0).toLocaleString()}
          </CardContent>
        </Card>
      )}

      {(detail.callbacks || []).length > 0 && (
        <Card className="bg-white dark:bg-slate-900 border-slate-200/85 rounded-xl shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-[#0B2228] dark:text-white">
              Webhook Callbacks ({detail.callbacks.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {detail.callbacks.map((cb) => (
              <div key={cb._id} className="border border-slate-200/80 dark:border-slate-800 rounded-lg p-3">
                <p><strong>{cb.processingStatus}</strong> — {cb.processingMessage}</p>
                <p className="text-[11px] text-slate-400 tabular-nums">{new Date(cb.receivedAt).toLocaleString("en-KE")}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <ReversePaymentModal
        transaction={txn}
        open={reverseOpen}
        onOpenChange={setReverseOpen}
      />
      <RequeuePaymentModal
        transaction={txn}
        open={requeueOpen}
        onOpenChange={setRequeueOpen}
      />
      <UpdatePaymentModal
        transaction={txn}
        open={updateOpen}
        onOpenChange={setUpdateOpen}
      />
    </div>
  );
}
