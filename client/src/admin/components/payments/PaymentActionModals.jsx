import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../../services/adminService";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  RotateCcw,
  RefreshCw,
  PencilLine,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  CreditCard
} from "lucide-react";

export function getReconBadgeMeta(txn = {}) {
  const status = String(txn.status || "").toLowerCase();
  const recon = String(txn.reconciliationStatus || "").toLowerCase();

  if (status === "reversed" || status === "refunded" || recon === "reversed") {
    return {
      label: "Reversed",
      className: "bg-red-50 text-[#DC2626] border-red-200"
    };
  }
  if (status === "failed" || status === "cancelled") {
    return {
      label: "Failed",
      className: "bg-rose-50 text-[#DC2626] border-rose-200"
    };
  }
  if (
    recon === "reconciled" ||
    (status === "paid" && !["unmatched", "amount_mismatch", "pending"].includes(recon)) ||
    txn.isWorkspacePayment
  ) {
    return {
      label: "Matched",
      className: "bg-[#059669]/12 text-[#059669] border-[#059669]/30"
    };
  }
  return {
    label: "Unreconciled",
    className: "bg-amber-50 text-amber-800 border-amber-200"
  };
}

export function ReversePaymentModal({ transaction, open, onOpenChange, onSuccess }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) setReason("");
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => adminService.reversePayment(transaction._id, reason.trim()),
    onSuccess: () => {
      toast({
        title: "Payment Reversed",
        description: `${transaction.internalTransactionId || transaction.accountReference} reversed and linked invoice reopened.`
      });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payment-detail", transaction._id] });
      queryClient.invalidateQueries({ queryKey: ["admin-reconciliation-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (err) => toast({ variant: "destructive", title: "Reversal Failed", description: err.message })
  });

  if (!transaction) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-[#DC2626] flex items-center gap-2">
            <RotateCcw className="w-4.5 h-4.5" />
            Initiate Payment Reversal / Refund
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Reverse erroneous or duplicate settlement{" "}
            <strong className="font-mono text-[#0B2228] dark:text-white">
              {transaction.providerReference || transaction.internalTransactionId}
            </strong>{" "}
            for{" "}
            <strong className="tabular-nums text-[#0B2228] dark:text-white">
              {transaction.currency || "KES"} {Number(transaction.amountPaid || transaction.amount || 0).toLocaleString()}
            </strong>
            . This reopens any linked invoice and writes an immutable audit entry.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-1">
          <Label className="text-xs font-semibold">Reversal Audit Reason (min 4 characters) *</Label>
          <Textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Duplicate M-Pesa C2B settlement verified with landlord statement..."
            className="text-xs rounded-lg"
          />
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending} className="text-xs rounded-lg cursor-pointer">
            Cancel
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending || reason.trim().length < 4}
            onClick={() => mutation.mutate()}
            className="bg-[#DC2626] hover:bg-red-700 text-white text-xs rounded-lg cursor-pointer"
          >
            {mutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Confirm Reversal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RequeuePaymentModal({ transaction, open, onOpenChange, onSuccess }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) setNote("");
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => adminService.requeuePayment(transaction._id, { reason: note.trim() }),
    onSuccess: (res) => {
      toast({
        title: "Transaction Requeued",
        description: res.message || "Webhook processing and ledger sync re-triggered."
      });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payment-detail", transaction._id] });
      queryClient.invalidateQueries({ queryKey: ["admin-reconciliation-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-reconciliation-callbacks"] });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (err) => toast({ variant: "destructive", title: "Requeue Failed", description: err.message })
  });

  if (!transaction) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-[#0B2228] dark:text-white flex items-center gap-2">
            <RefreshCw className="w-4.5 h-4.5 text-amber-600" />
            Requeue Webhook &amp; Ledger Sync
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Re-trigger gateway verification, STK push callback replay, and ledger reconciliation for{" "}
            <strong className="font-mono text-[#0B2228] dark:text-white">
              {transaction.accountReference || transaction.internalTransactionId}
            </strong>{" "}
            ({transaction.provider}).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-1">
          <Label className="text-xs font-semibold">Requeue Note (Optional)</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Delayed M-Pesa callback received; re-syncing ledger..."
            className="text-xs h-9 rounded-lg"
          />
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending} className="text-xs rounded-lg cursor-pointer">
            Cancel
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
            className="bg-amber-600 hover:bg-amber-700 text-white text-xs rounded-lg cursor-pointer"
          >
            {mutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Trigger Requeue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UpdatePaymentModal({ transaction, open, onOpenChange, onSuccess }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [providerReference, setProviderReference] = useState("");
  const [accountReference, setAccountReference] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [status, setStatus] = useState("settled");
  const [reconciliationStatus, setReconciliationStatus] = useState("reconciled");
  const [landlordId, setLandlordId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [paymentMethodDetail, setPaymentMethodDetail] = useState("");
  const [notes, setNotes] = useState("");

  const { data: usersData } = useQuery({
    queryKey: ["admin-users-for-payment-remap"],
    queryFn: () => adminService.getUsers({ limit: 100 }),
    enabled: open
  });

  useEffect(() => {
    if (open && transaction) {
      setProviderReference(transaction.providerReference || "");
      setAccountReference(transaction.accountReference || "");
      setAmountPaid(String(transaction.amountPaid ?? transaction.amount ?? ""));
      const s = String(transaction.status || "").toLowerCase();
      setStatus(s === "paid" ? "settled" : s === "processing" ? "partial" : s === "unmatched" ? "disputed" : s || "settled");
      setReconciliationStatus(transaction.reconciliationStatus || (s === "paid" ? "reconciled" : "pending"));
      setLandlordId(transaction.landlordId?._id || transaction.landlordId || "");
      setInvoiceNumber(transaction.invoiceId?.invoiceNumber || "");
      setPaymentMethodDetail(transaction.paymentMethodDetail || "");
      setNotes("");
    }
  }, [open, transaction]);

  const mutation = useMutation({
    mutationFn: () =>
      adminService.updatePayment(transaction._id, {
        providerReference,
        accountReference,
        amountPaid: amountPaid === "" ? undefined : Number(amountPaid),
        status,
        reconciliationStatus,
        landlordId: landlordId || undefined,
        invoiceNumber: invoiceNumber.trim() || undefined,
        paymentMethodDetail,
        notes: notes.trim()
      }),
    onSuccess: () => {
      toast({
        title: "Payment Updated",
        description: `Metadata and reconciliation status saved for ${transaction.internalTransactionId || accountReference}.`
      });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payment-detail", transaction._id] });
      queryClient.invalidateQueries({ queryKey: ["admin-reconciliation-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (err) => toast({ variant: "destructive", title: "Update Failed", description: err.message })
  });

  if (!transaction) return null;

  const landlords = usersData?.items || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-[#0B2228] dark:text-white flex items-center gap-2">
            <PencilLine className="w-4.5 h-4.5 text-[#059669]" />
            Update Payment Metadata &amp; Status
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Attach/correct M-Pesa or bank receipt codes, remap landlord/invoice, or override settlement status for{" "}
            <strong className="font-mono text-[#0B2228] dark:text-white">{transaction.internalTransactionId}</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-1 text-xs">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">M-Pesa / Bank Receipt Code</Label>
            <Input
              value={providerReference}
              onChange={(e) => setProviderReference(e.target.value)}
              placeholder="e.g., SJK89A12BC"
              className="h-9 text-xs font-mono rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Account Reference</Label>
            <Input
              value={accountReference}
              onChange={(e) => setAccountReference(e.target.value)}
              placeholder="Account / Bill ref"
              className="h-9 text-xs font-mono rounded-lg"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Payment Status Override</Label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-900"
            >
              <option value="settled">Settled (Paid)</option>
              <option value="partial">Partial</option>
              <option value="disputed">Disputed (Unmatched)</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Reconciliation State</Label>
            <select
              value={reconciliationStatus}
              onChange={(e) => setReconciliationStatus(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-900"
            >
              <option value="reconciled">Matched (Reconciled)</option>
              <option value="unmatched">Unreconciled (Unmatched)</option>
              <option value="amount_mismatch">Amount Mismatch</option>
              <option value="pending">Pending Recon</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Amount Paid ({transaction.currency || "KES"})</Label>
            <Input
              type="number"
              min="0"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              className="h-9 text-xs tabular-nums rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Link / Reassign Invoice #</Label>
            <Input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="e.g., SUB-2026-0008-042A"
              className="h-9 text-xs font-mono rounded-lg"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold">Reassign Landlord Account</Label>
            <select
              value={landlordId}
              onChange={(e) => setLandlordId(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs bg-white dark:bg-slate-900"
            >
              <option value="">Keep current landlord ({transaction.landlordId?.name || "Current"})</option>
              {landlords.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold">Payment Method / Channel Detail</Label>
            <Input
              value={paymentMethodDetail}
              onChange={(e) => setPaymentMethodDetail(e.target.value)}
              placeholder="e.g., M-Pesa Paybill 400200 · Manual Bank Slip"
              className="h-9 text-xs rounded-lg"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold">Audit Note / Justification</Label>
            <Textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the verification reference or correction applied..."
              className="text-xs rounded-lg"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending} className="text-xs rounded-lg cursor-pointer">
            Cancel
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
            className="bg-[#059669] hover:bg-[#047857] text-white text-xs rounded-lg cursor-pointer"
          >
            {mutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Save Payment Update
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TransactionDetailModal({
  transaction,
  open,
  onOpenChange,
  onOpenReverse,
  onOpenRequeue,
  onOpenUpdate,
  onOpenFullPage
}) {
  const { data: detail, isLoading } = useQuery({
    queryKey: ["admin-payment-detail", transaction?._id],
    queryFn: () => adminService.getPaymentDetail(transaction._id),
    enabled: Boolean(open && transaction?._id && !transaction?.isWorkspacePayment)
  });

  if (!transaction) return null;

  const txn = detail?.transaction || transaction;
  const badge = getReconBadgeMeta(txn);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl rounded-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="text-base font-bold font-mono text-[#0B2228] dark:text-white flex items-center gap-2">
                <CreditCard className="w-4.5 h-4.5 text-[#059669]" />
                {txn.internalTransactionId || txn.accountReference}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Account Ref: <span className="font-mono">{txn.accountReference}</span> · Receipt:{" "}
                <span className="font-mono">{txn.providerReference || "Unassigned"}</span>
              </DialogDescription>
            </div>
            <Badge variant="outline" className={`text-[10.5px] font-bold uppercase ${badge.className}`}>
              {badge.label}
            </Badge>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin inline mr-2 text-[#059669]" />
            Loading full gateway telemetry...
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Amount Paid</span>
                <strong className="text-sm font-extrabold text-[#0B2228] dark:text-white tabular-nums">
                  {txn.currency || "KES"} {Number(txn.amountPaid || txn.amount || 0).toLocaleString()}
                </strong>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Gateway / Channel</span>
                <strong className="text-xs font-bold capitalize text-[#0B2228] dark:text-white">
                  {txn.provider} · {txn.paymentChannel || "ledger"}
                </strong>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Raw Status</span>
                <strong className="text-xs font-bold uppercase text-[#0B2228] dark:text-white">{txn.status}</strong>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/75 dark:border-slate-700">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Landlord / Scope</span>
                <strong className="text-xs font-bold text-[#0B2228] dark:text-white truncate block">
                  {txn.landlordId?.name || txn.customerName || "ODPP Protected"}
                </strong>
              </div>
            </div>

            {(txn.failureReason || txn.reversalReason) && (
              <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/70 text-rose-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{txn.reversalReason ? "Reversal Reason" : "Gateway Failure Diagnostics"}</p>
                  <p className="mt-0.5">{txn.reversalReason || txn.failureReason}</p>
                </div>
              </div>
            )}

            {detail?.invoice && (
              <div className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#0B2228] dark:text-white">
                    Linked Invoice <span className="font-mono text-[#059669]">{detail.invoice.invoiceNumber}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Total KES {Number(detail.invoice.totalAmount || 0).toLocaleString()} · Paid KES{" "}
                    {Number(detail.invoice.amountPaid || 0).toLocaleString()} · Balance KES{" "}
                    {Number(detail.invoice.balanceDue || 0).toLocaleString()}
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] uppercase">{detail.invoice.status}</Badge>
              </div>
            )}

            {(detail?.callbacks || []).length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Recent Webhook Callbacks ({detail.callbacks.length})
                </p>
                <div className="max-h-36 overflow-y-auto space-y-1.5">
                  {detail.callbacks.map((cb) => (
                    <div key={cb._id} className="p-2.5 rounded-lg border border-slate-200/75 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0B2228] dark:text-white truncate">
                          {cb.processingStatus} — <span className="font-normal text-slate-600 dark:text-slate-300">{cb.processingMessage || "Logged"}</span>
                        </p>
                        <p className="text-[10.5px] text-slate-400 tabular-nums">
                          {cb.receivedAt ? new Date(cb.receivedAt).toLocaleString("en-KE") : "—"}
                        </p>
                      </div>
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${cb.processingStatus === "processed" ? "text-[#059669]" : "text-amber-500"}`} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Explicit Operational Actions inside Transaction Detail Modal */}
            {!transaction.isWorkspacePayment && (
              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenReverse(txn)}
                    className="h-8.5 px-3 text-xs font-semibold rounded-lg border-[#DC2626]/45 text-[#DC2626] hover:bg-red-50 hover:border-[#DC2626] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reverse
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenRequeue(txn)}
                    className="h-8.5 px-3 text-xs font-semibold rounded-lg border-amber-300 bg-amber-50/70 text-amber-800 hover:bg-amber-100 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Requeue
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => onOpenUpdate(txn)}
                    className="h-8.5 px-3 text-xs font-semibold rounded-lg bg-[#059669] hover:bg-[#047857] text-white cursor-pointer"
                  >
                    <PencilLine className="w-3.5 h-3.5 mr-1.5" /> Update Payment
                  </Button>
                </div>

                {onOpenFullPage && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onOpenFullPage(txn)}
                    className="h-8 text-xs text-slate-600 hover:text-[#0B2228] cursor-pointer"
                  >
                    Full Page <ExternalLink className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
