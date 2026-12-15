import React, { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { cn } from "@/lib/utils";
import DwelloLogo from "@/components/DwelloLogo";
import { adminHref } from "../utils/msimamiziMode";
import {
  LayoutGrid,
  Users,
  Building2,
  CreditCard,
  Layers,
  BarChart3,
  LifeBuoy,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Activity,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronRight,
  ArrowLeftRight,
  UserPlus,
  UsersRound,
  MessageSquareText,
  PlusCircle,
  AlertTriangle,
  Wallet,
  Megaphone
} from "lucide-react";

export const ADMIN_NAV_GROUPS = [
  {
    group: "Command",
    items: [
      { id: "overview", label: "Dashboard", path: "/", icon: LayoutGrid }
    ]
  },
  {
    group: "Customer Ops",
    items: [
      { id: "users", label: "Members / Landlords", path: "/users", icon: Users },
      { id: "properties", label: "Properties", path: "/properties", icon: Building2 },
      { id: "tenants", label: "Registered Tenants", path: "/tenants", icon: UsersRound }
    ]
  },
  {
    group: "Revenue & Billing",
    items: [
      { id: "subscriptions", label: "Subscriptions & Plans", path: "/subscriptions", icon: Layers },
      {
        id: "transactions",
        label: "Transactions",
        path: "/payments",
        icon: ArrowLeftRight,
        children: [
          { id: "payments", label: "Payments & Recon", path: "/payments", icon: CreditCard },
          { id: "reconciliation", label: "Discrepancies", path: "/payments?tab=reconciliation", icon: AlertTriangle },
          { id: "reports", label: "Reports & Exports", path: "/reports", icon: BarChart3 }
        ]
      },
      { id: "wallets", label: "SMS & API Wallets", path: "/wallets", icon: Wallet }
    ]
  },
  {
    group: "Support & Outreach",
    items: [
      { id: "support", label: "Contacts & Support", path: "/support", icon: LifeBuoy },
      { id: "support-log", label: "Support Activity Log", path: "/support/log", icon: MessageSquareText },
      { id: "broadcasts", label: "Broadcasts", path: "/broadcasts", icon: Megaphone }
    ]
  },
  {
    group: "Content & Portfolio",
    items: [
      { id: "blogs", label: "Blogs & Articles", path: "/blogs", icon: BookOpen },
      { id: "projects", label: "Projects Portfolio", path: "/projects", icon: Briefcase }
    ]
  },
  {
    group: "Platform & Trust",
    items: [
      { id: "team", label: "Team & Roles", path: "/team", icon: UserPlus },
      { id: "settings", label: "Platform Settings", path: "/settings", icon: Settings },
      { id: "activity", label: "Security & Audit Logs", path: "/activity", icon: ShieldAlert },
      { id: "system-health", label: "System Health", path: "/system-health", icon: Activity }
    ]
  }
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) =>
  g.items.flatMap((it) => (it.children ? it.children : [it]))
);

export default function AdminSidebar({ user, onClose, isCollapsed = false }) {
  const [location] = useLocation();
  const searchString = useSearch();
  const [openMenus, setOpenMenus] = useState({ transactions: true });

  const toggleMenu = (id) => {
    setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isItemActive = (itemPath) => {
    const targetHref = adminHref(itemPath);
    if (itemPath === "/") {
      return location === targetHref || location === `${targetHref}/`;
    }
    if (itemPath === "/users") {
      return (location === targetHref || location.startsWith(`${targetHref}/`)) && location !== adminHref("/users/new");
    }
    if (itemPath === "/subscriptions") {
      return (location === targetHref || location.startsWith(`${targetHref}/`)) && location !== adminHref("/subscriptions/plans/new");
    }
    if (itemPath === "/support") {
      return (location === targetHref || location.startsWith(`${targetHref}/`)) && !location.startsWith(adminHref("/support/log"));
    }
    if (itemPath === "/payments?tab=reconciliation") {
      return location === adminHref("/payments") && new URLSearchParams(searchString).get("tab") === "reconciliation";
    }
    if (itemPath === "/payments") {
      const isRecon = new URLSearchParams(searchString).get("tab") === "reconciliation";
      return (location === targetHref || location.startsWith(`${targetHref}/`)) && !isRecon;
    }
    return location === targetHref || location.startsWith(`${targetHref}/`);
  };

  if (isCollapsed) {
    return (
      <div className="flex flex-col h-full bg-[#0B2228] text-slate-300 select-none border-r border-white/10 w-17 items-center justify-between py-3">
        <Link href={adminHref("/")} onClick={onClose} title="Msimamizi Control Centre" className="cursor-pointer mb-2">
          <div className="w-9 h-9 rounded-xl bg-linear-to-br from-[#059669] to-[#047857] text-white font-extrabold text-sm flex items-center justify-center shadow-md shadow-emerald-950/40">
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
                      ? "text-white bg-[#059669]/22 border border-[#10B981]/40 shadow-xs"
                      : "text-slate-400 hover:text-white hover:bg-white/6"
                  )}
                >
                  <item.icon className={cn("w-4 h-4 shrink-0", active && "text-emerald-400")} />
                </div>
              </Link>
            );
          })}
        </div>

        <div className="w-full pt-3 border-t border-white/10 flex flex-col items-center" title="Msimamizi Admin">
          <div className="w-8 h-8 rounded-full bg-[#059669]/20 border border-[#10B981]/35 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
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
    <div className="flex flex-col h-full bg-[#0B2228] text-slate-300 select-none border-r border-white/10">
      {/* Compact Brand Header Aligned with Top Navbar */}
      <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#091C21]">
        <Link href={adminHref("/")} onClick={onClose} className="cursor-pointer flex items-center gap-2.5 min-w-0">
          <DwelloLogo className="justify-start scale-90 origin-left" />
        </Link>
      </div>

      {/* Categorized Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {ADMIN_NAV_GROUPS.map((section, idx) => (
          <div key={section.group || `standalone-${idx}`} className="space-y-1">
            {section.group && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400/75">
                {section.group}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                if (item.children) {
                  const anyChildActive = item.children.some((c) => isItemActive(c.path));
                  const isOpen = openMenus[item.id] ?? anyChildActive;
                  return (
                    <div key={item.id} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleMenu(item.id)}
                        className={cn(
                          "w-full group relative flex items-center gap-3 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-all duration-150 cursor-pointer",
                          anyChildActive
                            ? "text-white font-semibold bg-[#059669]/22 border border-[#10B981]/35 shadow-xs"
                            : "text-slate-300/85 hover:text-white hover:bg-white/6 border border-transparent"
                        )}
                      >
                        <item.icon
                          className={cn(
                            "w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105",
                            anyChildActive ? "text-emerald-400" : "text-slate-400 group-hover:text-emerald-300"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                        {isOpen ? (
                          <ChevronDown className="ml-auto w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronRight className="ml-auto w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="pl-6 space-y-0.5 py-0.5">
                          {item.children.map((sub) => {
                            const subHref = adminHref(sub.path);
                            const subActive = isItemActive(sub.path);
                            return (
                              <Link key={sub.id} href={subHref} onClick={onClose}>
                                <div
                                  className={cn(
                                    "flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12px] transition-all cursor-pointer",
                                    subActive
                                      ? "text-emerald-300 font-semibold bg-white/8"
                                      : "text-slate-400 hover:text-white hover:bg-white/5"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "w-1.5 h-1.5 rounded-full shrink-0",
                                      subActive ? "bg-emerald-400" : "bg-slate-500"
                                    )}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                const href = adminHref(item.path);
                const active = isItemActive(item.path);
                return (
                  <Link key={item.id} href={href} onClick={onClose}>
                    <div
                      className={cn(
                        "group relative flex items-center gap-3 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-all duration-150 cursor-pointer",
                        active
                          ? "text-white font-semibold bg-[#059669]/22 border border-[#10B981]/35 shadow-xs"
                          : "text-slate-300/85 hover:text-white hover:bg-white/6 border border-transparent"
                      )}
                    >
                      <item.icon
                        className={cn(
                          "w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105",
                          active ? "text-emerald-400" : "text-slate-400 group-hover:text-emerald-300"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                      {active && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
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
      <div className="p-3 border-t border-white/10 bg-[#08191E]">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/5 border border-white/10">
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-[#059669] to-[#047857] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials || "SA"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{user?.name || "Super Admin"}</p>
            <p className="text-[10px] text-emerald-300 flex items-center gap-1 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              AfriNexTech Control
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
