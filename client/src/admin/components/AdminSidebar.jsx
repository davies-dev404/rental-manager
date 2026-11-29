import React from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import DwelloLogo from "@/components/DwelloLogo";
import { adminHref } from "../utils/msimamiziMode";
import {
  LayoutGrid,
  Users,
  Building2,
  UserCheck,
  CreditCard,
  Layers,
  BarChart3,
  LifeBuoy,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Activity,
  BookOpen,
  Briefcase
} from "lucide-react";

export const ADMIN_NAV_GROUPS = [
  {
    group: "Command",
    items: [
      { id: "overview", label: "Overview", path: "/", icon: LayoutGrid },
      { id: "system-health", label: "System Health", path: "/system-health", icon: Activity }
    ]
  },
  {
    group: "Customer 360°",
    items: [
      { id: "users", label: "Landlords & Users", path: "/users", icon: Users },
      { id: "properties", label: "Properties", path: "/properties", icon: Building2 },
      { id: "tenants", label: "Tenants (ODPP)", path: "/tenants", icon: UserCheck }
    ]
  },
  {
    group: "Revenue & Billing",
    items: [
      { id: "payments", label: "Financial Recon", path: "/payments", icon: CreditCard },
      { id: "subscriptions", label: "Subscriptions", path: "/subscriptions", icon: Layers },
      { id: "reports", label: "Reports & Exports", path: "/reports", icon: BarChart3 }
    ]
  },
  {
    group: "AfriNexTech Website",
    items: [
      { id: "support", label: "Contacts & Support", path: "/support", icon: LifeBuoy },
      { id: "blogs", label: "Blogs & Articles", path: "/blogs", icon: BookOpen },
      { id: "projects", label: "Projects Portfolio", path: "/projects", icon: Briefcase }
    ]
  },
  {
    group: "Platform & Trust",
    items: [
      { id: "settings", label: "Platform Settings", path: "/settings", icon: Settings },
      { id: "activity", label: "Security & Audit Logs", path: "/activity", icon: ShieldAlert }
    ]
  }
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export default function AdminSidebar({ user, onClose, isCollapsed = false }) {
  const [location] = useLocation();

  const isItemActive = (itemPath) => {
    const targetHref = adminHref(itemPath);
    if (itemPath === "/") {
      return location === targetHref || location === `${targetHref}/`;
    }
    return location === targetHref || location.startsWith(`${targetHref}/`);
  };

  if (isCollapsed) {
    return (
      <div className="flex flex-col h-full bg-[#08172b] text-[#9fb6cc] select-none border-r border-white/10 w-17 items-center justify-between py-3">
        <Link href={adminHref("/")} onClick={onClose} title="Msimamizi 360° Overview" className="cursor-pointer mb-2">
          <div className="w-9 h-9 rounded-xl bg-linear-to-br from-[#00a99d] to-[#007d74] text-white font-extrabold text-sm flex items-center justify-center shadow-md shadow-[#00a99d]/20">
            M
          </div>
        </Link>

        <div className="flex-1 w-full overflow-y-auto space-y-1 px-2 py-2">
          {ADMIN_NAV_ITEMS.map((item) => {
            const href = adminHref(item.path);
            const active = isItemActive(item.path);
            return (
              <Link key={item.id} href={href} onClick={onClose} title={item.label}>
                <div
                  className={cn(
                    "relative flex items-center justify-center h-10 w-full rounded-xl transition-all cursor-pointer",
                    active
                      ? "text-white bg-linear-to-r from-[#00a99d]/25 to-[#00a99d]/10 border border-[#00a99d]/40 shadow-xs"
                      : "text-[#7e9ab5] hover:text-white hover:bg-white/5"
                  )}
                >
                  <item.icon className={cn("w-4 h-4 shrink-0", active && "text-[#00d4c8]")} />
                </div>
              </Link>
            );
          })}
        </div>

        <div className="w-full pt-3 border-t border-white/10 flex flex-col items-center" title="Msimamizi Admin">
          <div className="w-8 h-8 rounded-full bg-[#00a99d]/15 border border-[#00a99d]/30 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-[#00d4c8]" />
          </div>
        </div>
      </div>
    );
  }

  const initials = String(user?.name || "SA")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  return (
    <div className="flex flex-col h-full bg-linear-to-b from-[#08172b] via-[#0b1f3a] to-[#081526] text-[#9fb6cc] select-none border-r border-white/10">
      {/* Compact Brand Header Aligned with Top Navbar */}
      <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between shrink-0">
        <Link href={adminHref("/")} onClick={onClose} className="cursor-pointer flex items-center gap-2.5 min-w-0">
          <DwelloLogo className="justify-start scale-90 origin-left" />
        </Link>
        <span className="text-[9.5px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#00a99d]/15 text-[#00d4c8] border border-[#00a99d]/30 shrink-0">
          SaaS 360°
        </span>
      </div>

      {/* Categorized Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {ADMIN_NAV_GROUPS.map((section) => (
          <div key={section.group} className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#5e7d9b]">
              {section.group}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const href = adminHref(item.path);
                const active = isItemActive(item.path);
                return (
                  <Link key={item.id} href={href} onClick={onClose}>
                    <div
                      className={cn(
                        "group relative flex items-center gap-3 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-all duration-150 cursor-pointer",
                        active
                          ? "text-white font-semibold bg-linear-to-r from-[#00a99d]/25 via-[#00a99d]/12 to-transparent border border-[#00a99d]/30 shadow-xs"
                          : "text-[#9fb6cc] hover:text-white hover:bg-white/6 border border-transparent"
                      )}
                    >
                      <item.icon
                        className={cn(
                          "w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105",
                          active ? "text-[#00d4c8]" : "text-[#6f8eac] group-hover:text-white"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                      {active && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#00d4c8] shadow-[0_0_8px_#00d4c8]" />
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Standalone Admin Workspace Card */}
      <div className="p-3 border-t border-white/10 bg-black/20">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/4 border border-white/10">
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-[#00a99d] to-[#007a71] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials || "SA"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{user?.name || "Super Admin"}</p>
            <p className="text-[10px] text-[#00d4c8] flex items-center gap-1 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              AfriNexTech Control
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
