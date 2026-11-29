import React, { useState } from "react";
import { useLocation } from "wouter";
import { adminHref } from "../../utils/msimamiziMode";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ShieldCheck,
  UserCheck,
  Ban,
  RefreshCw,
  KeyRound,
  Send,
  Download,
  Trash2,
  Edit3,
  Bell,
  Loader2,
  Award
} from "lucide-react";

export default function ControlsTab({
  user,
  onUpdateStatus,
  onAccountAction,
  onExportData,
  isMutating
}) {
  const [, setLocation] = useLocation();
  const [confirmState, setConfirmState] = useState(null);
  const [confirmReason, setConfirmReason] = useState("");

  const openConfirm = (cfg) => {
    setConfirmReason("");
    setConfirmState(cfg);
  };

  return (
    <div className="space-y-4">
      {confirmState && (
        <Card className="p-4 border-[#00a99d]/40 bg-slate-50 dark:bg-slate-900 rounded-xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1.5 flex-1">
            <p className="font-bold text-[#0d2240] dark:text-white">
              {confirmState.title}: {user.email}
            </p>
            {confirmState.requireReason && (
              <Input
                value={confirmReason}
                onChange={(e) => setConfirmReason(e.target.value)}
                placeholder="Reason for audit log (minimum 3 characters)..."
                className="h-8 text-xs max-w-md bg-white dark:bg-slate-800"
              />
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              disabled={isMutating}
              onClick={() => setConfirmState(null)}
              className="h-8 text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isMutating || (confirmState.requireReason && confirmReason.trim().length < 3)}
              onClick={async () => {
                await confirmState.onConfirm(confirmReason.trim());
                setConfirmState(null);
              }}
              className={`h-8 text-xs text-white cursor-pointer ${
                confirmState.confirmVariant === "destructive" ? "bg-rose-600 hover:bg-rose-700" : "bg-[#0d2240] hover:bg-[#16385E]"
              }`}
            >
              {isMutating && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              {confirmState.confirmLabel}
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Account & Verification Actions */}
        <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
          <CardHeader className="pb-2 border-b border-[#E1E7EF] dark:border-slate-800">
            <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">
              Account &amp; Status Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 grid grid-cols-1 gap-2">
            {!user.isVerified && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  openConfirm({
                    title: "Verify User Account",
                    confirmLabel: "Verify Account",
                    onConfirm: () => onAccountAction({ action: "verify" })
                  })
                }
                className="justify-start h-9 text-xs cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 mr-2 text-[#16A36A]" /> Verify Account
              </Button>
            )}

            {user.accountStatus !== "active" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  openConfirm({
                    title: "Reactivate Account",
                    confirmLabel: "Reactivate Account",
                    onConfirm: () => onUpdateStatus({ accountStatus: "active", reason: "Reactivated via Account Controls page" })
                  })
                }
                className="justify-start h-9 text-xs cursor-pointer"
              >
                <UserCheck className="w-4 h-4 mr-2 text-[#16A36A]" /> Reactivate Account
              </Button>
            )}

            {user.accountStatus !== "suspended" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  openConfirm({
                    title: "Suspend Account",
                    confirmLabel: "Suspend Account",
                    confirmVariant: "destructive",
                    requireReason: true,
                    onConfirm: (reason) => onUpdateStatus({ accountStatus: "suspended", reason })
                  })
                }
                className="justify-start h-9 text-xs text-[#DC4545] border-rose-200 hover:bg-rose-50 cursor-pointer"
              >
                <Ban className="w-4 h-4 mr-2" /> Suspend Account
              </Button>
            )}

            {user.accountStatus !== "deactivated" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  openConfirm({
                    title: "Deactivate Account",
                    confirmLabel: "Deactivate Account",
                    confirmVariant: "destructive",
                    requireReason: true,
                    onConfirm: (reason) => onUpdateStatus({ accountStatus: "deactivated", reason })
                  })
                }
                className="justify-start h-9 text-xs text-[#DC4545] border-rose-200 hover:bg-rose-50 cursor-pointer"
              >
                <Ban className="w-4 h-4 mr-2" /> Deactivate Account
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                openConfirm({
                  title: "Soft-Delete Account",
                  confirmLabel: "Soft-Delete Account",
                  confirmVariant: "destructive",
                  requireReason: true,
                  onConfirm: (reason) => onAccountAction({ action: "soft_delete", reason })
                })
              }
              className="justify-start h-9 text-xs text-[#DC4545] border-rose-200 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 mr-2" /> Delete Account (Soft)
            </Button>
          </CardContent>
        </Card>

        {/* Security & Dedicated Management Pages */}
        <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
          <CardHeader className="pb-2 border-b border-[#E1E7EF] dark:border-slate-800">
            <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">
              Security &amp; Account Pages
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 grid grid-cols-1 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/edit`))}
              className="justify-start h-9 text-xs cursor-pointer"
            >
              <Edit3 className="w-4 h-4 mr-2 text-[#102B4C]" /> Edit Profile &amp; Contact Page
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/password`))}
              className="justify-start h-9 text-xs cursor-pointer"
            >
              <KeyRound className="w-4 h-4 mr-2 text-[#E9A23B]" /> Reset Password Page
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/notify`))}
              className="justify-start h-9 text-xs cursor-pointer"
            >
              <Bell className="w-4 h-4 mr-2 text-[#00B8B0]" /> Send Notification Page
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/subscriptions/override/${user._id}`))}
              className="justify-start h-9 text-xs cursor-pointer"
            >
              <Award className="w-4 h-4 mr-2 text-[#0d2240]" /> Subscription Override Page
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                openConfirm({
                  title: "Reset Account Access",
                  confirmLabel: "Reset Access",
                  onConfirm: () => onAccountAction({ action: "reset_access" })
                })
              }
              className="justify-start h-9 text-xs cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 mr-2 text-[#102B4C]" /> Revoke Sessions &amp; Reset Lockouts
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                openConfirm({
                  title: "Resend Verification OTP",
                  confirmLabel: "Resend Verification",
                  onConfirm: () => onAccountAction({ action: "resend_verification" })
                })
              }
              className="justify-start h-9 text-xs cursor-pointer"
            >
              <Send className="w-4 h-4 mr-2 text-[#00B8B0]" /> Resend Verification Email/OTP
            </Button>
          </CardContent>
        </Card>

        {/* Compliance & Data Exports */}
        <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
          <CardHeader className="pb-2 border-b border-[#E1E7EF] dark:border-slate-800">
            <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">
              ODPP &amp; Data Exports
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 space-y-2.5 text-xs">
            <p className="text-[#738197] leading-relaxed">
              Download the complete User 360° archive including profile KYC details, properties, tenants, payments, subscriptions, and audit records.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onExportData("json")}
              className="w-full justify-start h-9 text-xs cursor-pointer"
            >
              <Download className="w-4 h-4 mr-2 text-[#102B4C]" /> Export User 360° Data (JSON)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onExportData("csv")}
              className="w-full justify-start h-9 text-xs cursor-pointer"
            >
              <Download className="w-4 h-4 mr-2 text-[#00B8B0]" /> Export User 360° Data (CSV)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
