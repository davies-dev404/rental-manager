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
  AlertTriangle,
  Wallet,
  Megaphone
} from "lucide-react";

export const ADMIN_NAV_GROUPS = [
  {
    group: "Command",
    items: [
      { id: "overview", label: "Dashboard", path: "/", icon: LayoutGrid, permission: "can_view_dashboard" }
    ]
  },
  {
    group: "Customer Ops",
    items: [
      { id: "users", label: "Members / Landlords", path: "/users", icon: Users, permission: "can_manage_users" },
      { id: "properties", label: "Properties", path: "/properties", icon: Building2, permission: "can_manage_users" },
      { id: "tenants", label: "Registered Tenants", path: "/tenants", icon: UsersRound, permission: "can_manage_users" }
    ]
  },
  {
    group: "Revenue & Billing",
    items: [
      { id: "subscriptions", label: "Subscriptions & Plans", path: "/subscriptions", icon: Layers, permission: "can_manage_subscriptions" },
      {
        id: "transactions",
        label: "Transactions",
        path: "/payments",
        icon: ArrowLeftRight,
        permission: "can_view_transactions",
        children: [
          { id: "payments", label: "Payments & Recon", path: "/payments", icon: CreditCard, permission: "can_view_transactions" },
          { id: "reconciliation", label: "Discrepancies", path: "/payments?tab=reconciliation", icon: AlertTriangle, permission: "can_view_transactions" },
          { id: "reports", label: "Reports & Exports", path: "/reports", icon: BarChart3, permission: "can_view_transactions" }
        ]
      },
      { id: "wallets", label: "SMS & API Wallets", path: "/wallets", icon: Wallet, permission: "can_view_transactions" }
    ]
  },
  {
    group: "Support & Outreach",
    items: [
      { id: "support", label: "Contacts & Support", path: "/support", icon: LifeBuoy, permission: "can_manage_support" },
      { id: "support-log", label: "Support Activity Log", path: "/support/log", icon: MessageSquareText, permission: "can_manage_support" },
      { id: "broadcasts", label: "Broadcasts", path: "/broadcasts", icon: Megaphone, permission: "can_manage_support" }
    ]
  },
  {
    group: "Content & Portfolio",
    items: [
      { id: "blogs", label: "Blogs & Articles", path: "/blogs", icon: BookOpen, permission: "can_manage_content" },
      { id: "projects", label: "Projects Portfolio", path: "/projects", icon: Briefcase, permission: "can_manage_content" }
    ]
  },
  {
    group: "Platform & Trust",
    items: [
      { id: "team", label: "Team & Roles", path: "/team", icon: UserPlus, permission: "can_manage_team" },
      { id: "settings", label: "Platform Settings", path: "/settings", icon: Settings, permission: "can_manage_settings" },
      { id: "activity", label: "Security & Audit Logs", path: "/activity", icon: ShieldAlert, permission: "can_manage_team" },
      { id: "system-health", label: "System Health", path: "/system-health", icon: Activity, permission: "can_manage_settings" }
    ]
  }
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) =>
  g.items.flatMap((it) => (it.children ? it.children : [it]))
);

export function getRequiredPermissionForAdminPath(path) {
  const clean = String(path || "/").replace(/^\/msimamizi/, "") || "/";
  if (clean === "/" || clean === "") return "can_view_dashboard";
  if (clean.startsWith("/users") || clean.startsWith("/properties") || clean.startsWith("/tenants")) return "can_manage_users";
  if (clean.startsWith("/subscriptions")) return "can_manage_subscriptions";
  if (clean.startsWith("/payments") || clean.startsWith("/reports") || clean.startsWith("/wallets")) return "can_view_transactions";
  if (clean.startsWith("/support") || clean.startsWith("/broadcasts")) return "can_manage_support";
  if (clean.startsWith("/blogs") || clean.startsWith("/projects")) return "can_manage_content";
  if (clean.startsWith("/team") || clean.startsWith("/activity")) return "can_manage_team";
  if (clean.startsWith("/settings") || clean.startsWith("/system-health")) return "can_manage_settings";
  return null;
}

export default function AdminSidebar({ user, adminRole, hasPermission, onClose, isCollapsed = false }) {
  const [location] = useLocation();
  const searchString = useSearch();
  const [openMenus, setOpenMenus] = useState({ transactions: true });

  const canSee = (perm) => (typeof hasPermission === "function" ? hasPermission(perm) : true);

  const visibleGroups = ADMIN_NAV_GROUPS.map((section) => ({
    ...section,
    items: section.items
      .filter((item) => canSee(item.permission))
      .map((item) =>
        item.children
          ? { ...item, children: item.children.filter((sub) => canSee(sub.permission)) }
          : item
      )
  })).filter((section) => section.items.length > 0);

  const visibleFlatItems = visibleGroups.flatMap((g) =>
    g.items.flatMap((it) => (it.children ? it.children : [it]))
  );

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
      <div className="flex flex-col h-full bg-white text-slate-600 select-none border-r border-slate-200 w-17 items-center justify-between py-3">
        <Link href={adminHref("/")} onClick={onClose} title="Msimamizi Portal" className="cursor-pointer mb-2">
          <div className="w-9 h-9 rounded-xl bg-[#00529B] text-white font-extrabold text-sm flex items-center justify-center shadow-sm">
            M
          </div>
        </Link>

        <div className="flex-1 w-full overflow-y-auto space-y-1 px-2 py-2">
          {visibleFlatItems.map((item) => {
            const href = adminHref(item.path);
            const active = isItemActive(item.path);
            return (
              <Link key={item.id} href={href} onClick={onClose} title={item.label}>
                <div
                  className={cn(
                    "relative flex items-center justify-center h-10 w-full rounded-lg transition-all cursor-pointer",
                    active
                      ? "text-[#00529B] bg-[#EBF3FA] font-semibold"
                      : "text-slate-500 hover:text-[#00529B] hover:bg-slate-100"
                  )}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>

        <div className="w-full pt-3 border-t border-slate-200 flex flex-col items-center" title={adminRole?.name || "Admin"}>
          <div className="w-8 h-8 rounded-full bg-[#EBF3FA] border border-[#00529B]/20 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-[#00529B]" />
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
    <div className="flex flex-col h-full bg-white text-slate-700 select-none border-r border-slate-200">
      {/* Clean SHA-style Brand Header */}
      <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
        <Link href={adminHref("/")} onClick={onClose} className="cursor-pointer flex items-center gap-2 min-w-0">
          <DwelloLogo className="justify-start scale-90 origin-left" />
        </Link>
      </div>

      {/* Role Summary Card (SHA-inspired sidebar profile card) */}
      <div className="px-3 pt-3">
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#F4F7FB] border border-slate-200">
          <div className="w-8 h-8 rounded-lg bg-[#00529B] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials || "SA"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 truncate">{user?.name || "Administrator"}</p>
            <p className="text-[10px] font-medium text-[#00529B] truncate">
              {adminRole?.name || "Super Admin"}
            </p>
          </div>
        </div>
      </div>

      {/* Categorized Navigation (strictly permission-filtered) */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {visibleGroups.map((section, idx) => (
          <div key={section.group || `standalone-${idx}`} className="space-y-1">
            {section.group && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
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
                          "w-full group relative flex items-center gap-3 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all duration-150 cursor-pointer",
                          anyChildActive
                            ? "text-[#00529B] font-semibold bg-[#EBF3FA]"
                            : "text-slate-600 hover:text-[#00529B] hover:bg-slate-100/80"
                        )}
                      >
                        <item.icon className="w-4 h-4 shrink-0" />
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
                                      ? "text-[#00529B] font-semibold bg-[#EBF3FA]/70"
                                      : "text-slate-500 hover:text-[#00529B] hover:bg-slate-100/70"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "w-1.5 h-1.5 rounded-full shrink-0",
                                      subActive ? "bg-[#00529B]" : "bg-slate-300"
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
                        "group relative flex items-center gap-3 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all duration-150 cursor-pointer",
                        active
                          ? "text-[#00529B] font-semibold bg-[#EBF3FA]"
                          : "text-slate-600 hover:text-[#00529B] hover:bg-slate-100/80"
                      )}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
