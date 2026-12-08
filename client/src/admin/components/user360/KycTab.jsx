import React from "react";
import { useLocation } from "wouter";
import { adminHref } from "../../utils/msimamiziMode";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Mail,
  Phone,
  Building2,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Send,
  CreditCard,
  Activity,
  Info
} from "lucide-react";
import { formatDate, formatDateTime, formatKES, statusBadgeClass } from "./formatters";

export default function KycTab({
  userDetail,
  onAccountAction,
  isMutating
}) {
  const [, setLocation] = useLocation();
  const u = userDetail?.user || {};
  const summary = userDetail?.summary || {};
  const health = userDetail?.health || { score: 0, category: "At Risk", breakdown: [], missingProfileFields: [], incompleteTasks: [] };
  const engagement = userDetail?.engagement || {};
  const business = userDetail?.businessSettings || {};

  const healthTextColor =
    health.score >= 80 ? "text-[#16A36A]" : health.score >= 60 ? "text-[#00B8B0]" : health.score >= 40 ? "text-[#E9A23B]" : "text-[#DC4545]";
  const healthBarBg =
    health.score >= 80 ? "bg-[#16A36A]" : health.score >= 60 ? "bg-[#00B8B0]" : health.score >= 40 ? "bg-[#E9A23B]" : "bg-[#DC4545]";

  return (
    <div className="space-y-4">
      {/* Horizontal KYC Verification Banner */}
      <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${u.isVerified ? "bg-[#16A36A]/10 text-[#16A36A]" : "bg-[#E9A23B]/15 text-[#B47412]"}`}>
              {u.isVerified ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[#152238] dark:text-white">
                  Landlord Identity &amp; KYC Verification
                </h2>
                <Badge variant="outline" className={`text-[10.5px] font-semibold ${u.isVerified ? "bg-[#16A36A]/10 text-[#16A36A] border-[#16A36A]/30" : "bg-[#E9A23B]/15 text-[#B47412] border-[#E9A23B]/40"}`}>
                  {u.isVerified ? "KYC Verified" : "Pending Verification"}
                </Badge>
                <Badge variant="outline" className={`text-[10.5px] capitalize ${statusBadgeClass(u.accountStatus)}`}>
                  {String(u.accountStatus || "active").replace(/_/g, " ")}
                </Badge>
              </div>
              <p className="text-xs text-[#738197] mt-0.5">
                Registered identity, contact, location, business details, and verification controls.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${u._id}/edit`))}
              className="h-8 text-xs border-[#E1E7EF] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Edit Landlord Details
            </Button>
            {!u.isVerified && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isMutating}
                  onClick={() => onAccountAction?.({ action: "resend_verification" })}
                  className="h-8 text-xs border-[#E1E7EF] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 mr-1.5 text-[#00B8B0]" /> Resend Verification
                </Button>
                <Button
                  size="sm"
                  disabled={isMutating}
                  onClick={() => onAccountAction?.({ action: "verify" })}
                  className="h-8 text-xs bg-[#16A36A] hover:bg-[#138858] text-white cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 mr-1.5" /> Verify Account
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Horizontal 3-Column User Details, Settlement/Tax, and KYC Completeness */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Core Registered User Details */}
        <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
          <CardHeader className="pb-2 border-b border-[#E1E7EF] dark:border-slate-800">
            <CardTitle className="text-sm font-bold text-[#152238] dark:text-white">
              Registered Contact &amp; Identity
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">Full Name</span>
              <strong className="text-[#152238] dark:text-white">{u.name || "—"}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">Landlord ID</span>
              <strong className="text-[#152238] dark:text-white font-mono">{u.landlordCode || `MF-${String(u._id || "").slice(-8).toUpperCase()}`}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">National ID / Passport</span>
              <strong className="text-[#152238] dark:text-white font-mono">
                {u.identificationNumber ? `${u.identificationType === "passport" ? "Passport" : "National ID"} · ${u.identificationNumber}` : "Not provided"}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#00B8B0]" /> Email Address
              </span>
              <strong className="text-[#152238] dark:text-white truncate">{u.email || "—"}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#00B8B0]" /> Phone Number
              </span>
              <strong className="text-[#152238] dark:text-white">{u.phone || "Not provided"}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">Alternative Phone</span>
              <strong className="text-[#152238] dark:text-white">{u.alternativePhone || "Not provided"}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">County / Sub-county</span>
              <strong className="text-[#152238] dark:text-white">{[u.county, u.subCounty].filter(Boolean).join(" / ") || "Not provided"}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">Gender / Date of Birth</span>
              <strong className="text-[#152238] dark:text-white">
                {[u.gender, u.dateOfBirth ? formatDate(u.dateOfBirth) : ""].filter(Boolean).join(" · ") || "Not provided"}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#00B8B0]" /> Company / Agency
              </span>
              <strong className="text-[#152238] dark:text-white">{u.companyName || "Individual Landlord"}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#00B8B0]" /> Physical Address
              </span>
              <strong className="text-[#152238] dark:text-white truncate max-w-44">{u.address || "Not provided"}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#00B8B0]" /> Registered Date
              </span>
              <strong className="text-[#152238] dark:text-white">{formatDate(u.createdAt)}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 py-1">
              <span className="text-[#738197] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#00B8B0]" /> Last Active / Login
              </span>
              <strong className="text-[#152238] dark:text-white">{formatDateTime(engagement?.lastActiveAt || u.lastLoginAt)}</strong>
            </div>
          </CardContent>
        </Card>

        {/* Column 2: Compliance, M-Pesa & Subscription Snapshot */}
        <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
          <CardHeader className="pb-2 border-b border-[#E1E7EF] dark:border-slate-800">
            <CardTitle className="text-sm font-bold text-[#152238] dark:text-white flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-[#00B8B0]" /> Compliance &amp; Settlement Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">Account Role</span>
              <Badge variant="outline" className="text-[10.5px] capitalize">
                {u.role === "admin" || u.role === "landlord" ? "Landlord" : u.role}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">KRA Tax PIN</span>
              <strong className="text-[#152238] dark:text-white font-mono">{u.kraPin || "Not provided"}</strong>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">Business Registration</span>
              <strong className="text-[#152238] dark:text-white font-mono">{u.businessRegistrationNumber || "Not provided"}</strong>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">M-Pesa Settlement Mode</span>
              <strong className="text-[#152238] dark:text-white">{business?.mpesaType || "Paybill"}</strong>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">Paybill / Business Number</span>
              <strong className="text-[#152238] dark:text-white font-mono">
                {business?.paybillNumber || business?.integrations?.mpesa?.shortcode || business?.tillNumber || "Not set"}
              </strong>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">Account Number</span>
              <strong className="text-[#152238] dark:text-white font-mono">
                {business?.accountNumber || business?.paybillAccount || "Not set"}
              </strong>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">Subscription Plan</span>
              <strong className="text-[#102B4C] dark:text-[#00B8B0]">{summary.planName || "Starter"}</strong>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[#738197]">SaaS Payments Paid</span>
              <strong className="text-[#00B8B0]">
                {formatKES(summary.saasSubscriptionPaidTotal || 0)} ({summary.saasSubscriptionPaymentsCount || 0})
              </strong>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-[#738197]">Total Logins / Account Age</span>
              <strong className="text-[#152238] dark:text-white">
                {engagement.totalLogins || 0} logins · {engagement.accountAgeDays || 0}d
              </strong>
            </div>
          </CardContent>
        </Card>

        {/* Column 3: Account Health & KYC Completeness */}
        <Card className="bg-white dark:bg-slate-900 border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs">
          <CardHeader className="pb-2 border-b border-[#E1E7EF] dark:border-slate-800 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-[#152238] dark:text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#00B8B0]" /> KYC &amp; Profile Health
              <span title="Calculated from profile completeness, verification, properties, tenants, payments, and recent activity.">
                <Info className="w-3.5 h-3.5 text-[#738197]" />
              </span>
            </CardTitle>
            <Badge variant="outline" className={`text-[10.5px] font-semibold ${statusBadgeClass(health.score >= 60 ? "active" : health.score >= 40 ? "warning" : "danger")}`}>
              {health.category}
            </Badge>
          </CardHeader>
          <CardContent className="pt-3 space-y-3 text-xs">
            <div className="flex items-end justify-between">
              <div>
                <span className={`text-2xl font-extrabold ${healthTextColor}`}>{health.score}</span>
                <span className="text-[#738197] text-xs font-medium"> / 100</span>
              </div>
              <span className="text-[11px] text-[#738197]">
                30d Activity: <strong className="text-[#152238] dark:text-white">{engagement.recentActivity30d || 0} events</strong>
              </span>
            </div>
            <div className="w-full h-2 bg-[#F4F6FA] dark:bg-slate-800 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all ${healthBarBg}`} style={{ width: `${health.score}%` }} />
            </div>

            <div className="space-y-1.5">
              {(health.breakdown || []).map((item) => (
                <div key={item.label} className="flex items-center justify-between text-[11px]">
                  <span className="text-[#738197]">{item.label}</span>
                  <span className="font-semibold text-[#152238] dark:text-slate-200">{item.score}/{item.max}</span>
                </div>
              ))}
            </div>

            {(health.missingProfileFields?.length > 0 || health.incompleteTasks?.length > 0) && (
              <div className="pt-2 border-t border-[#E1E7EF] dark:border-slate-800 space-y-1">
                {health.missingProfileFields?.length > 0 && (
                  <p className="text-[11px] text-[#738197]">
                    <strong className="text-[#152238] dark:text-slate-200">Missing Profile:</strong>{" "}
                    {health.missingProfileFields.join(", ")}
                  </p>
                )}
                {health.incompleteTasks?.length > 0 && (
                  <p className="text-[11px] text-[#B47412]">
                    <strong>Pending Tasks:</strong> {health.incompleteTasks.slice(0, 2).join(" · ")}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
