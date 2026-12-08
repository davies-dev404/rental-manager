import React from "react";
import { useLocation } from "wouter";
import { adminHref } from "../../utils/msimamiziMode";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Bell,
  ShieldCheck,
  Search,
  Lock,
  SlidersHorizontal
} from "lucide-react";
import { getInitials, statusBadgeClass } from "./formatters";

export default function User360Header({
  user,
  activeSection,
  globalSearch,
  onGlobalSearchChange
}) {
  const [, setLocation] = useLocation();

  const statusLabel = String(user.accountStatus || "active").replace(/_/g, " ");
  const roleLabel = user.role === "admin" || user.role === "landlord" ? "Landlord" : user.role;

  return (
    <div className="space-y-2.5">
      <Card className="bg-white dark:bg-slate-900 border border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs px-4 py-3">
        <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
          {/* Left: Strictly Horizontal Identity Strip */}
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation(adminHref("/users"))}
              className="h-8 px-2.5 text-xs border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA] shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Members
            </Button>

            <div className="w-9 h-9 rounded-lg bg-[#102B4C] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
              {getInitials(user.name)}
            </div>

            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#152238] dark:text-white tracking-tight truncate">
                {user.name}
              </h1>
              <Badge variant="outline" className={`text-[10.5px] capitalize font-semibold ${statusBadgeClass(user.accountStatus)}`}>
                {statusLabel}
              </Badge>
              <Badge
                variant="outline"
                className={`text-[10.5px] font-medium inline-flex items-center gap-1 ${
                  user.isVerified
                    ? "bg-[#16A36A]/10 text-[#16A36A] border-[#16A36A]/30"
                    : "bg-[#E9A23B]/15 text-[#B47412] border-[#E9A23B]/40"
                }`}
              >
                {user.isVerified ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                {user.isVerified ? "Verified" : "Unverified"}
              </Badge>
              <Badge variant="outline" className="text-[10.5px] capitalize bg-[#102B4C]/5 text-[#102B4C] border-[#102B4C]/20">
                {roleLabel}
              </Badge>
            </div>
          </div>

          {/* Right: Horizontal Search + Dedicated Action Page Links (Zero Popups) */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="relative w-44 sm:w-48">
              <Search className="w-3.5 h-3.5 text-[#738197] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search landlord data..."
                className="h-8 pl-8 pr-2.5 text-xs border-[#E1E7EF] bg-[#F4F6FA]/60 focus:bg-white"
              />
            </div>

            <Button
              size="sm"
              variant={activeSection === "kyc" ? "default" : "outline"}
              onClick={() => setLocation(adminHref(`/users/${user._id}/kyc`))}
              className={`h-8 text-xs cursor-pointer ${
                activeSection === "kyc"
                  ? "bg-[#00a99d] hover:bg-[#008f85] text-white"
                  : "border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA]"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5" /> KYC
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/edit`))}
              className="h-8 text-xs border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Edit
            </Button>

            <Button
              size="icon"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/password`))}
              className="h-8 w-8 border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA] cursor-pointer"
              title="Reset Password"
              aria-label="Reset Password"
            >
              <Lock className="w-3.5 h-3.5 text-[#00a99d]" />
            </Button>

            <Button
              size="sm"
              onClick={() => setLocation(adminHref(`/users/${user._id}/notify`))}
              className="h-8 text-xs bg-[#102B4C] hover:bg-[#16385E] text-white cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 mr-1.5" /> Notify
            </Button>

            <Button
              size="sm"
              variant={activeSection === "controls" ? "default" : "outline"}
              onClick={() => setLocation(adminHref(`/users/${user._id}/controls`))}
              className={`h-8 text-xs cursor-pointer ${
                activeSection === "controls"
                  ? "bg-[#102B4C] hover:bg-[#16385E] text-white"
                  : "border-[#E1E7EF] text-[#152238] hover:bg-[#F4F6FA]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" /> Controls
            </Button>
          </div>
        </div>

        {user.suspendedReason && (
          <div className="mt-2.5 p-2.5 rounded-lg bg-[#DC4545]/10 border border-[#DC4545]/25 text-xs text-[#DC4545] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Active Restriction:</strong> {user.suspendedReason}
            </span>
          </div>
        )}
      </Card>
    </div>
  );
}
