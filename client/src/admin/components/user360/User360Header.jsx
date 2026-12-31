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
      <Card className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.03)] px-4 py-3.5">
        <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
          {/* Left: Strictly Horizontal Identity Strip */}
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation(adminHref("/users"))}
              className="h-8 px-2.5 text-xs border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] rounded-xl shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Members
            </Button>

            <div className="w-9 h-9 rounded-xl bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/20 font-bold text-xs flex items-center justify-center shrink-0">
              {getInitials(user.name)}
            </div>

            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#101828] tracking-tight truncate">
                {user.name}
              </h1>
              <Badge variant="outline" className={`text-[10.5px] capitalize font-semibold ${statusBadgeClass(user.accountStatus)}`}>
                {statusLabel}
              </Badge>
              <Badge
                variant="outline"
                className={`text-[10.5px] font-medium inline-flex items-center gap-1 ${
                  user.isVerified
                    ? "bg-[#E7F7F4] text-[#168F83] border-[#168F83]/25"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {user.isVerified ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                {user.isVerified ? "Verified" : "Unverified"}
              </Badge>
              <Badge variant="outline" className="text-[10.5px] capitalize bg-[#F5F7F9] text-[#344054] border-[#EAECF0]">
                {roleLabel}
              </Badge>
            </div>
          </div>

          {/* Right: Horizontal Search + Dedicated Action Page Links (Zero Popups) */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="relative w-44 sm:w-48">
              <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search landlord data..."
                className="h-8 pl-8 pr-2.5 text-xs border-[#EAECF0] bg-[#F5F7F9] rounded-xl focus-visible:bg-white focus-visible:border-[#168F83]"
              />
            </div>

            <Button
              size="sm"
              variant={activeSection === "kyc" ? "default" : "outline"}
              onClick={() => setLocation(adminHref(`/users/${user._id}/kyc`))}
              className={`h-8 text-xs rounded-xl cursor-pointer ${
                activeSection === "kyc"
                  ? "bg-[#168F83] hover:bg-[#12786E] text-white"
                  : "border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83]"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5" /> KYC
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/edit`))}
              className="h-8 text-xs border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83] rounded-xl cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Edit
            </Button>

            <Button
              size="icon"
              variant="outline"
              onClick={() => setLocation(adminHref(`/users/${user._id}/password`))}
              className="h-8 w-8 border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] rounded-xl cursor-pointer"
              title="Reset Password"
              aria-label="Reset Password"
            >
              <Lock className="w-3.5 h-3.5 text-[#168F83]" />
            </Button>

            <Button
              size="sm"
              onClick={() => setLocation(adminHref(`/users/${user._id}/notify`))}
              className="h-8 text-xs bg-[#168F83] hover:bg-[#12786E] text-white rounded-xl cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 mr-1.5" /> Notify
            </Button>

            <Button
              size="sm"
              variant={activeSection === "controls" ? "default" : "outline"}
              onClick={() => setLocation(adminHref(`/users/${user._id}/controls`))}
              className={`h-8 text-xs rounded-xl cursor-pointer ${
                activeSection === "controls"
                  ? "bg-[#168F83] hover:bg-[#12786E] text-white"
                  : "border-[#EAECF0] text-[#344054] hover:bg-[#E7F7F4] hover:text-[#168F83]"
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
