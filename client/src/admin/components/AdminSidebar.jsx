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
  const [collapsedGroups, setCollapsedGroups] = useState({});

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

  const toggleGroup = (group) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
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
      <div className="flex flex-col h-full bg-white text-[#344054] select-none border-r border-[#EAECF0] w-18 items-center justify-between py-3">
        <Link href={adminHref("/")} onClick={onClose} title="Msimamizi Portal" className="cursor-pointer mb-2">
          <div className="w-9 h-9 rounded-xl bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/25 font-extrabold text-sm flex items-center justify-center shadow-2xs hover:bg-[#168F83] hover:text-white transition-colors">
            M
          </div>
        </Link>

        <div className="flex-1 w-full overflow-y-auto space-y-1 px-2 py-2">
          {visibleFlatItems.map((item) => {
            const href = adminHref(item.path);
            const active = isItemActive(item.path);
            return (
              <Link
                key={item.id}
                href={href}
                onClick={onClose}
                title={item.label}
                aria-label={item.label}
                className="group relative block"
              >
                <div
                  className={cn(
                    "relative flex items-center justify-center h-10 w-full rounded-xl transition-all cursor-pointer",
                    active
                      ? "text-[#168F83] bg-[#E7F7F4] font-semibold"
                      : "text-[#667085] hover:text-[#168F83] hover:bg-[#F5F7F9]"
                  )}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                </div>
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full top-1/2 -translate-y-1/2 ml-2.5 z-50 whitespace-nowrap rounded-lg bg-[#101828] px-2.5 py-1 text-[11px] font-medium text-white shadow-lg">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        <div
          className="w-full pt-3 border-t border-[#EAECF0] flex flex-col items-center"
          title={`${user?.name || "Super Admin"} · ${adminRole?.name || "Administrator"}`}
        >
          <div className="w-8 h-8 rounded-full bg-[#E7F7F4] border border-[#168F83]/25 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-[#168F83]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white text-[#344054] select-none border-r border-[#EAECF0]">
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-[#EAECF0] flex items-center justify-center shrink-0 bg-white">
        <Link href={adminHref("/")} onClick={onClose} className="cursor-pointer flex items-center justify-center w-full">
          <DwelloLogo className="justify-center" />
        </Link>
      </div>

      {/* Categorized Navigation (strictly permission-filtered) */}
      <nav aria-label="Msimamizi Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {visibleGroups.map((section, idx) => {
          const isGroupCollapsed = Boolean(collapsedGroups[section.group]);
          return (
            <div key={section.group || `standalone-${idx}`} className="space-y-1">
              {section.group && (
                <button
                  type="button"
                  onClick={() => toggleGroup(section.group)}
                  className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-bold uppercase tracking-[0.09em] text-[#98A2B3] hover:text-[#667085] transition-colors cursor-pointer"
                >
                  <span>{section.group}</span>
                  <ChevronDown
                    className={cn(
                      "w-3 h-3 transition-transform duration-200",
                      isGroupCollapsed && "-rotate-90"
                    )}
                  />
                </button>
              )}

              {!isGroupCollapsed && (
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
                                ? "text-[#168F83] font-semibold bg-[#E7F7F4]"
                                : "text-[#344054] hover:text-[#168F83] hover:bg-[#F5F7F9]"
                            )}
                          >
                            <item.icon
                              className={cn(
                                "w-4 h-4 shrink-0 transition-colors",
                                anyChildActive ? "text-[#168F83]" : "text-[#667085] group-hover:text-[#168F83]"
                              )}
                            />
                            <span className="truncate">{item.label}</span>
                            {isOpen ? (
                              <ChevronDown className="ml-auto w-3.5 h-3.5 text-[#98A2B3]" />
                            ) : (
                              <ChevronRight className="ml-auto w-3.5 h-3.5 text-[#98A2B3]" />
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
                                          ? "text-[#168F83] font-semibold bg-[#E7F7F4]"
                                          : "text-[#667085] hover:text-[#168F83] hover:bg-[#F5F7F9]"
                                      )}
                                    >
                                      <span
                                        className={cn(
                                          "w-1.5 h-1.5 rounded-full shrink-0",
                                          subActive ? "bg-[#168F83]" : "bg-[#D0D5DD]"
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
                              ? "text-[#168F83] font-semibold bg-[#E7F7F4]"
                              : "text-[#344054] hover:text-[#168F83] hover:bg-[#F5F7F9]"
                          )}
                        >
                          <item.icon
                            className={cn(
                              "w-4 h-4 shrink-0 transition-colors",
                              active ? "text-[#168F83]" : "text-[#667085] group-hover:text-[#168F83]"
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
