import React, { useState } from "react";
import { useLocation } from "wouter";
import { adminHref } from "../../utils/msimamiziMode";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from "@/components/ui/dropdown-menu";
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Bell,
  MoreHorizontal,
  Ban,
  UserCheck,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Download,
  Trash2,
  Send,
  Loader2,
  Search,
  Lock
} from "lucide-react";
import { formatDate, formatDateTime, getInitials, statusBadgeClass } from "./formatters";

export default function User360Header({
  user,
  engagement,
  globalSearch,
  onGlobalSearchChange,
  onUpdateStatus,
  onAccountAction,
  onExportData,
  isMutating
}) {
  const [, setLocation] = useLocation();
  const [confirmState, setConfirmState] = useState(null);
  const [confirmReason, setConfirmReason] = useState("");

  const statusLabel = String(user.accountStatus || "active").replace(/_/g, " ");
  const roleLabel = user.role === "admin" || user.role === "landlord" ? "Landlord" : user.role;

  const openInlineConfirm = (cfg) => {
    setConfirmReason("");
    setConfirmState(cfg);
  };

  return (
    <div className="space-y-3">
      <Card className="bg-white dark:bg-slate-900 border border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          {/* Left: Back button + Avatar + Identity */}
          <div className="flex items-start gap-3.5 min-w-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation(adminHref("/users"))}
              className="h-8 px-2.5 text-xs border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA] shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Users
            </Button>

            <div className="w-12 h-12 rounded-xl bg-[#102B4C] text-white font-bold text-base flex items-center justify-center shrink-0 shadow-xs">
              {getInitials(user.name)}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-[#152238] dark:text-white tracking-tight truncate">
                  {user.name}
                </h1>
                <Badge variant="outline" className={`text-[11px] capitalize font-semibold ${statusBadgeClass(user.accountStatus)}`}>
                  {statusLabel}
                </Badge>
                <Badge
                  variant="outline"
                  className={`text-[11px] font-medium flex items-center gap-1 ${
                    user.isVerified
                      ? "bg-[#16A36A]/10 text-[#16A36A] border-[#16A36A]/30"
                      : "bg-[#E9A23B]/15 text-[#B47412] border-[#E9A23B]/40"
                  }`}
                >
                  {user.isVerified ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                  {user.isVerified ? "Verified" : "Unverified"}
                </Badge>
                <Badge variant="outline" className="text-[11px] capitalize bg-[#102B4C]/5 text-[#102B4C] border-[#102B4C]/20">
                  {roleLabel}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#738197]">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#00B8B0]" />
                  <span className="text-[#152238] dark:text-slate-200 font-medium">{user.email}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#00B8B0]" />
                  <span>{user.phone || "No phone"}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#00B8B0]" />
                  <span>{user.companyName || "Individual Landlord"}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#738197] pt-0.5">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Registered: <strong className="text-[#152238] dark:text-slate-300 font-medium">{formatDate(user.createdAt)}</strong>
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Last Active: <strong className="text-[#152238] dark:text-slate-300 font-medium">{formatDateTime(engagement?.lastActiveAt || user.lastLoginAt)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Global Profile Search + Dedicated Page Navigation Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative w-full sm:w-48">
              <Search className="w-3.5 h-3.5 text-[#738197] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search profile data..."
                className="h-8 pl-8 pr-2.5 text-xs border-[#E1E7EF] bg-[#F4F6FA]/60 focus:bg-white"
              />
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/edit`))}
              className="h-8 text-xs border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Edit User
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/password`))}
              className="h-8 text-xs border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA] cursor-pointer"
              title="Reset Password"
            >
              <Lock className="w-3.5 h-3.5 text-[#00a99d]" />
            </Button>

            <Button
              size="sm"
              onClick={() => setLocation(adminHref(`/users/${user._id}/notify`))}
              className="h-8 text-xs bg-[#102B4C] hover:bg-[#16385E] text-white cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 mr-1.5" /> Send Notification
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA] cursor-pointer"
                >
                  <MoreHorizontal className="w-4 h-4 mr-1" /> More Actions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 text-xs">
                <DropdownMenuLabel className="text-[11px] text-[#738197]">Account Controls</DropdownMenuLabel>
                {!user.isVerified && (
                  <DropdownMenuItem
                    onClick={() =>
                      openInlineConfirm({
                        title: "Verify User Account",
                        confirmLabel: "Verify Account",
                        onConfirm: () => onAccountAction({ action: "verify" })
                      })
                    }
                    className="cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 mr-2 text-[#16A36A]" /> Verify Account
                  </DropdownMenuItem>
                )}

                {user.accountStatus !== "active" && (
                  <DropdownMenuItem
                    onClick={() =>
                      openInlineConfirm({
                        title: "Reactivate Account",
                        confirmLabel: "Reactivate Account",
                        onConfirm: () => onUpdateStatus({ accountStatus: "active", reason: "Reactivated via User 360 header" })
                      })
                    }
                    className="cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 mr-2 text-[#16A36A]" /> Reactivate Account
                  </DropdownMenuItem>
                )}

                {user.accountStatus !== "suspended" && (
                  <DropdownMenuItem
                    onClick={() =>
                      openInlineConfirm({
                        title: "Suspend Account",
                        confirmLabel: "Suspend Account",
                        confirmVariant: "destructive",
                        requireReason: true,
                        onConfirm: (reason) => onUpdateStatus({ accountStatus: "suspended", reason })
                      })
                    }
                    className="cursor-pointer text-[#DC4545]"
                  >
                    <Ban className="w-3.5 h-3.5 mr-2" /> Suspend Account
                  </DropdownMenuItem>
                )}

                {user.accountStatus !== "deactivated" && (
                  <DropdownMenuItem
                    onClick={() =>
                      openInlineConfirm({
                        title: "Deactivate Account",
                        confirmLabel: "Deactivate Account",
                        confirmVariant: "destructive",
                        requireReason: true,
                        onConfirm: (reason) => onUpdateStatus({ accountStatus: "deactivated", reason })
                      })
                    }
                    className="cursor-pointer text-[#DC4545]"
                  >
                    <Ban className="w-3.5 h-3.5 mr-2" /> Deactivate Account
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[11px] text-[#738197]">Security &amp; Recovery</DropdownMenuLabel>

                <DropdownMenuItem
                  onClick={() =>
                    openInlineConfirm({
                      title: "Reset Account Access",
                      confirmLabel: "Reset Access",
                      onConfirm: () => onAccountAction({ action: "reset_access" })
                    })
                  }
                  className="cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-2 text-[#102B4C]" /> Reset Account Access
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => setLocation(adminHref(`/users/${user._id}/password`))}
                  className="cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 mr-2 text-[#E9A23B]" /> Reset Password
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() =>
                    openInlineConfirm({
                      title: "Resend Verification OTP",
                      confirmLabel: "Resend Verification",
                      onConfirm: () => onAccountAction({ action: "resend_verification" })
                    })
                  }
                  className="cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 mr-2 text-[#00B8B0]" /> Resend Verification
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onExportData("json")} className="cursor-pointer">
                  <Download className="w-3.5 h-3.5 mr-2 text-[#102B4C]" /> Export User Data (JSON)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExportData("csv")} className="cursor-pointer">
                  <Download className="w-3.5 h-3.5 mr-2 text-[#00B8B0]" /> Export User Data (CSV)
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    openInlineConfirm({
                      title: "Soft-Delete Account",
                      confirmLabel: "Soft-Delete Account",
                      confirmVariant: "destructive",
                      requireReason: true,
                      onConfirm: (reason) => onAccountAction({ action: "soft_delete", reason })
                    })
                  }
                  className="cursor-pointer text-[#DC4545]"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Account (Soft)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {user.suspendedReason && (
          <div className="mt-3 p-2.5 rounded-lg bg-[#DC4545]/10 border border-[#DC4545]/25 text-xs text-[#DC4545] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Active Restriction:</strong> {user.suspendedReason}
            </span>
          </div>
        )}
      </Card>

      {/* Inline Action Confirmation Card (Zero Popup Modals) */}
      {confirmState && (
        <Card className="p-4 border-[#00a99d]/40 bg-slate-50 dark:bg-slate-900 rounded-xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1 flex-1">
            <p className="font-bold text-[#0d2240] dark:text-white">{confirmState.title}: {user.email}</p>
            {confirmState.requireReason && (
              <Input
                value={confirmReason}
                onChange={(e) => setConfirmReason(e.target.value)}
                placeholder="Reason for audit log..."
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
    </div>
  );
}
