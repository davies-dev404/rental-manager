import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import DwelloLogo from "@/components/DwelloLogo";
import {
  LayoutGrid,
  DollarSign,
  User,
  Home,
  BarChart2,
  Mail,
  Settings,
  Headphones,
  Video,
  ChevronDown,
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  FlaskConical,
  Search,
  Power,
  Zap,
  Wrench,
  FileText,
  Receipt,
  CreditCard,
  TrendingDown,
  TrendingUp,
  Building2,
  Layers,
  FolderTree,
  FileSpreadsheet,
  Sliders,
  Database,
  Bell,
  UserCheck,
  Files,
  MessageSquare,
  Users,
  FormInput,
  Smartphone,
  History,
  RefreshCw,
  ShieldCheck,
  Wallet,
  Check
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { ActionModals } from "@/components/dashboard/Modals";
import { GlobalSearchBar } from "./GlobalSearchBar";
import MaintenanceBanner from "@/components/MaintenanceBanner";
import { api, API_URL, getAuthHeaders } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

function SidebarNavigation({ onClose, onOpenModal, isCollapsed = false }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const [isDemoMode, setIsDemoMode] = useState(() => {
    return user?.isDemoMode === true || localStorage.getItem("dwello_demo_mode") === "true";
  });
  const [isProcessingDemo, setIsProcessingDemo] = useState(false);

  useEffect(() => {
    if (user?.isDemoMode !== undefined) {
      setIsDemoMode(Boolean(user.isDemoMode));
    }
  }, [user?.isDemoMode]);

  const handleToggleDemoMode = async () => {
    const next = !isDemoMode;
    if (
      next &&
      !window.confirm(
        "Switch to Demo Mode? You will explore sample Kenyan properties and tenants. Your real live data will remain safely saved and untouched."
      )
    ) {
      return;
    }
    setIsProcessingDemo(true);
    try {
      if (next) {
        await api.seedDemoMode();
        toast({
          title: "Demo Mode Activated 🚀",
          description: "Sample Kenyan properties & tenants loaded. Your live data remains safely preserved."
        });
      } else {
        await api.clearDemoMode();
        toast({
          title: "Live Mode Active 🎉",
          description: "Sample demo data cleared. Your real properties and records are restored."
        });
      }
      setIsDemoMode(next);
      localStorage.setItem("dwello_demo_mode", String(next));
      const stored = localStorage.getItem("rental_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        parsed.isDemoMode = next;
        localStorage.setItem("rental_user", JSON.stringify(parsed));
      }
      queryClient.invalidateQueries();
      window.location.reload();
    } catch (err) {
      toast({
        title: "Action Failed",
        description: err.message,
        variant: "destructive"
      });
    } finally {
      setIsProcessingDemo(false);
    }
  };

  // Expand Financials, Property/Unit, Reports, and Settings by default
  const [expandedMenus, setExpandedMenus] = useState({
    financials: true,
    property: true,
    reports: true,
    settings: true
  });

  const toggleSubmenu = (menu) => {
    setExpandedMenus((prev) => ({ ...prev, [menu]: !prev[menu] }));
  };

  // Track search query parameter for active tabs (e.g. ?tab=backup)
  const [currentQueryTab, setCurrentQueryTab] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("tab") || "general";
    }
    return "general";
  });

  useEffect(() => {
    const handleUrlChange = () => {
      const tab = new URLSearchParams(window.location.search).get("tab") || "general";
      setCurrentQueryTab(tab);
    };
    window.addEventListener("popstate", handleUrlChange);
    window.addEventListener("dwello_tab_change", handleUrlChange);
    return () => {
      window.removeEventListener("popstate", handleUrlChange);
      window.removeEventListener("dwello_tab_change", handleUrlChange);
    };
  }, []);

  const handleTabClick = (href) => {
    if (onClose) onClose();
    if (href.includes("?tab=")) {
      const tab = href.split("?tab=")[1];
      setCurrentQueryTab(tab);
      window.dispatchEvent(new CustomEvent("dwello_tab_change", { detail: { tab } }));
    }
  };

  const menuItems = [
    {
      id: "dashboard",
      icon: LayoutGrid,
      label: "Dashboard",
      href: "/dashboard"
    },
    {
      id: "financials",
      icon: DollarSign,
      label: "Financials",
      hasSubmenu: true,
      subItems: [
        { label: "Invoices", href: "/financials/invoices", icon: Receipt },
        { label: "Payments", href: "/financials/payments", icon: CreditCard },
        { label: "Expenses", href: "/financials/expenses", icon: TrendingDown }
      ]
    },
    {
      id: "tenants",
      icon: User,
      label: "Tenants",
      href: "/tenants"
    },
    {
      id: "property",
      icon: Home,
      label: "Property/Unit",
      hasSubmenu: true,
      subItems: [
        { label: "Properties", href: "/properties", icon: Building2 },
        { label: "Units", href: "/units", icon: Layers },
        { label: "Utilities", href: "/utilities", icon: Zap },
        { label: "Maintenance", href: "/maintenance", icon: Wrench },
        { label: "Property Grouping", href: "/property-grouping", icon: FolderTree }
      ]
    },
    {
      id: "reports",
      icon: BarChart2,
      label: "Reports",
      hasSubmenu: true,
      subItems: [
        { label: "Statements", href: "/reports/statements", icon: FileSpreadsheet },
        { label: "Insights", href: "/reports/insights", icon: TrendingUp }
      ]
    },
    {
      id: "communication",
      icon: Mail,
      label: "Communication",
      href: "/reminders"
    },
    {
      id: "billing",
      icon: CreditCard,
      label: "Billing & Plans",
      href: "/billing"
    },
    {
      id: "settings",
      icon: Settings,
      label: "Settings",
      hasSubmenu: true,
      subItems: [
        { label: "General", href: "/settings?tab=general", tabId: "general", icon: Sliders },
        { label: "Backup", href: "/settings?tab=backup", tabId: "backup", icon: Database },
        { label: "Alerts", href: "/settings?tab=alerts", tabId: "alerts", icon: Bell },
        { label: "Account Info", href: "/settings?tab=account", tabId: "account", icon: UserCheck },
        { label: "Documents (beta)", href: "/settings?tab=documents", tabId: "documents", icon: Files },
        { label: "Custom Message Template", href: "/settings?tab=templates", tabId: "templates", icon: MessageSquare },
        { label: "Team", href: "/settings?tab=team", tabId: "team", icon: Users },
        { label: "Custom Fields", href: "/settings?tab=custom_fields", tabId: "custom_fields", icon: FormInput },
        { label: "Billing", href: "/settings?tab=billing", tabId: "billing", icon: CreditCard },
        { label: "MPESA Transactions", href: "/settings?tab=mpesa", tabId: "mpesa", icon: Smartphone },
        { label: "Audit Trail", href: "/settings?tab=audit", tabId: "audit", icon: History }
      ]
    }
  ];

  if (isCollapsed) {
    return (
      <div className="flex flex-col h-full bg-white text-[#344054] select-none border-r border-[#EAECF0] w-18 items-center justify-between py-3">
        <Link href="/dashboard" onClick={onClose} title="MakaziFlow Dashboard" className="cursor-pointer mb-2">
          <div className="w-9 h-9 rounded-xl bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/25 font-extrabold text-sm flex items-center justify-center shadow-2xs hover:bg-[#168F83] hover:text-white transition-colors">
            M
          </div>
        </Link>

        {/* Main Navigation Icons */}
        <div className="flex-1 w-full overflow-y-auto space-y-1 px-2 py-2">
          {menuItems.map((item) => {
            const isDashboard = item.id === "dashboard";
            const isTopActive = isDashboard
              ? location === "/" || location === "/dashboard"
              : item.id === "property"
              ? location.startsWith("/properties") || location.startsWith("/units") || location.startsWith("/utilities") || location.startsWith("/maintenance") || location.startsWith("/property-grouping")
              : location.startsWith(item.href || (item.subItems ? item.subItems[0].href : "___"));

            const targetHref = item.href || (item.subItems ? item.subItems[0].href : "/dashboard");

            return (
              <Link key={item.id} href={targetHref} onClick={onClose} title={item.label} className="group relative block">
                <div
                  className={cn(
                    "relative flex items-center justify-center h-10 w-full rounded-xl transition-all cursor-pointer",
                    isTopActive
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

        {/* Footer Icons */}
        <div className="w-full pt-2.5 border-t border-[#EAECF0] flex flex-col items-center gap-2 bg-white pb-1">
          <Link href="/support" onClick={onClose} title="Support">
            <div className="p-2 text-[#667085] hover:text-[#168F83] hover:bg-[#E7F7F4] rounded-xl transition cursor-pointer">
              <Headphones className="w-4 h-4" />
            </div>
          </Link>
          <div
            onClick={() => {
              toast({
                title: "Tutorials Coming Soon",
                description: "MakaziFlow video tutorials and step-by-step guides are coming soon."
              });
            }}
            title="Tutorials — Coming Soon"
            className="p-2 text-[#667085] hover:text-[#168F83] hover:bg-[#E7F7F4] rounded-xl transition cursor-pointer"
          >
            <Video className="w-4 h-4" />
          </div>
          {/* Flask + Demo Switch */}
          <div className="flex items-center justify-center gap-1 pt-2 border-t border-[#EAECF0] w-full px-1" title="Demo Mode">
            <FlaskConical className="w-3.5 h-3.5 text-[#667085] shrink-0" />
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isDemoMode}
                onChange={handleToggleDemoMode}
                className="sr-only peer"
              />
              <div className="w-6.5 h-3.5 bg-[#D0D5DD] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[1.5px] after:left-[1.5px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-2.5 after:w-2.5 after:transition-all peer-checked:bg-[#168F83]"></div>
            </label>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white text-[#344054] select-none border-r border-[#EAECF0]">
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-[#EAECF0] flex items-center justify-center shrink-0 bg-white overflow-hidden">
        <Link href="/dashboard" onClick={onClose} className="cursor-pointer flex items-center justify-center w-full">
          <DwelloLogo className="justify-center" />
        </Link>
      </div>

      {/* Main Navigation List */}
      <div className="flex-1 overflow-y-auto py-3.5 px-3 space-y-1">
        {menuItems.map((item) => {
          const isDashboard = item.id === "dashboard";
          const isTopActive = isDashboard
            ? location === "/" || location === "/dashboard"
            : location.startsWith(item.href || "___");
          const isExpanded = expandedMenus[item.id];

          if (item.hasSubmenu) {
            return (
              <div key={item.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleSubmenu(item.id)}
                  className={cn(
                    "w-full group flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] font-medium transition-colors text-[#344054] hover:text-[#168F83] hover:bg-[#F5F7F9] cursor-pointer"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-4 h-4 text-[#667085] group-hover:text-[#168F83] shrink-0 transition-colors" />
                    <span>{item.label}</span>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#98A2B3]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[#98A2B3]" />
                  )}
                </button>

                {isExpanded && (
                  <div className="space-y-0.5 py-0.5 animate-in fade-in duration-200">
                    {item.subItems.map((sub, sIdx) => {
                      const SubIcon = sub.icon;

                      if (sub.action) {
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => {
                              if (onOpenModal) onOpenModal(sub.action);
                              if (onClose) onClose();
                            }}
                            className="w-full flex items-center gap-2.5 pl-9 pr-3 py-1.5 rounded-xl text-[12px] text-[#667085] hover:text-[#168F83] hover:bg-[#F5F7F9] transition-colors cursor-pointer text-left"
                          >
                            {SubIcon && (
                              <SubIcon className="w-3.5 h-3.5 shrink-0 text-[#98A2B3]" />
                            )}
                            <span>{sub.label}</span>
                          </button>
                        );
                      }

                      // Check sub-item active state
                      let isSubActive = false;
                      if (item.id === "settings") {
                        isSubActive =
                          (location === "/settings" || location.startsWith("/settings")) &&
                          currentQueryTab === (sub.tabId || "general");
                      } else {
                        isSubActive =
                          location === sub.href ||
                          (sub.href && sub.href !== "/" && location.startsWith(sub.href.split("?")[0]));
                      }

                      return (
                        <Link
                          key={sIdx}
                          href={sub.href}
                          onClick={() => handleTabClick(sub.href)}
                          className={cn(
                            "relative flex items-center gap-2.5 pl-9 pr-3 py-1.5 rounded-xl text-[12px] transition-colors cursor-pointer",
                            isSubActive
                              ? "text-[#168F83] font-semibold bg-[#E7F7F4]"
                              : "text-[#667085] hover:text-[#168F83] hover:bg-[#F5F7F9]"
                          )}
                        >
                          {SubIcon && (
                            <SubIcon
                              className={cn(
                                "w-3.5 h-3.5 shrink-0 transition-colors",
                                isSubActive ? "text-[#168F83]" : "text-[#98A2B3]"
                              )}
                            />
                          )}
                          <span>{sub.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link key={item.id} href={item.href} onClick={onClose}>
              <div
                className={cn(
                  "group relative flex items-center gap-3 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-colors cursor-pointer",
                  isTopActive
                    ? "text-[#168F83] font-semibold bg-[#E7F7F4]"
                    : "text-[#344054] hover:text-[#168F83] hover:bg-[#F5F7F9]"
                )}
              >
                <item.icon
                  className={cn(
                    "w-4 h-4 shrink-0 transition-colors",
                    isTopActive ? "text-[#168F83]" : "text-[#667085] group-hover:text-[#168F83]"
                  )}
                />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Sidebar Footer Controls */}
      <div className="p-3 border-t border-[#EAECF0] space-y-1 bg-[#F9FAFB]">
        <Link href="/support" onClick={onClose}>
          <div className="flex items-center gap-3 px-3 py-2 text-xs text-[#667085] hover:text-[#168F83] hover:bg-[#E7F7F4]/60 rounded-xl transition cursor-pointer">
            <Headphones className="w-3.5 h-3.5 text-[#98A2B3]" />
            <span>Support</span>
          </div>
        </Link>

        <div
          onClick={() => {
            toast({
              title: "Tutorials Coming Soon",
              description: "MakaziFlow video tutorials and step-by-step guides are coming soon."
            });
          }}
          className="flex items-center gap-3 px-3 py-2 text-xs text-[#667085] hover:text-[#168F83] hover:bg-[#E7F7F4]/60 rounded-xl transition cursor-pointer"
        >
          <Video className="w-3.5 h-3.5 text-[#98A2B3]" />
          <span>Tutorials</span>
          <span className="ml-auto text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#EAECF0] text-[#667085]">
            Soon
          </span>
        </div>

        <div className="pt-2 border-t border-[#EAECF0] flex items-center justify-between px-3 py-1 text-xs text-[#667085]">
          <div className="flex items-center gap-3">
            <FlaskConical className="w-3.5 h-3.5 text-[#98A2B3]" />
            <span>Demo mode</span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={isDemoMode}
              onChange={handleToggleDemoMode}
              className="sr-only peer"
            />
            <div className="w-8 h-4.5 bg-[#D0D5DD] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-[#168F83]"></div>
          </label>
        </div>
      </div>
    </div>
  );
}

export default function AppLayout({ children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const { user, logout } = useAuth();
  const searchString = useSearch();
  const mainRef = useRef(null);
  const switcherRef = useRef(null);
  const accountRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target)) {
        setSwitcherOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setSwitcherOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const userInitials = String(user?.name || user?.companyName || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  const userRoleLabel =
    user?.role === "tenant"
      ? "Tenant"
      : user?.role === "landlord" || user?.role === "admin"
      ? "Landlord / Manager"
      : user?.role || "Account";

  const { data: subState } = useQuery({
    queryKey: ["landlord-subscription-banner", user?._id],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/subscriptions/my`, {
        headers: getAuthHeaders(),
        credentials: "include"
      });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: Boolean(user && !user.isDemoMode && user.role !== "tenant"),
    staleTime: 15_000,
    refetchOnWindowFocus: true
  });

  const subStatus = subState?.activeSubscription?.status || subState?.entitlement?.status || subState?.subscription?.status;
  const isAuthoritativelyUnlocked = subState?.isLocked === false || subStatus === "active" || subStatus === "trial";
  const isPastDueSub = !isAuthoritativelyUnlocked && (subStatus === "grace_period" || subStatus === "past_due");
  const isLockedSub = !isAuthoritativelyUnlocked && (subState?.isLocked === true || subStatus === "expired" || subStatus === "suspended");

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location]);

  // Enforce 5-hour inactivity auto-logout and passive single-device session verification
  useEffect(() => {
    if (!user) return;
    const IDLE_TIMEOUT_MS = 5 * 60 * 60 * 1000;
    const PING_THROTTLE_MS = 5 * 60 * 1000;
    const CHECK_INTERVAL_MS = 45 * 1000;
    let lastInteractionAt = Date.now();
    let lastPingSentAt = Date.now();
    let idleTimerId = null;

    const handleIdleLogout = () => {
      sessionStorage.setItem(
        "makaziflow_auth_notice",
        "Your MakaziFlow session expired due to 5 hours of inactivity. Please sign in again."
      );
      logout();
    };

    const scheduleIdleTimer = () => {
      if (idleTimerId) clearTimeout(idleTimerId);
      idleTimerId = setTimeout(handleIdleLogout, IDLE_TIMEOUT_MS);
    };

    const onUserActivity = () => {
      const now = Date.now();
      lastInteractionAt = now;
      scheduleIdleTimer();
      if (now - lastPingSentAt >= PING_THROTTLE_MS) {
        lastPingSentAt = now;
        fetch(`${API_URL}/auth/ping`, {
          method: "POST",
          headers: getAuthHeaders(),
          credentials: "include",
        }).catch(() => {});
      }
    };

    const checkSessionValidity = async () => {
      if (Date.now() - lastInteractionAt >= IDLE_TIMEOUT_MS) {
        handleIdleLogout();
        return;
      }
      try {
        const res = await fetch(`${API_URL}/auth/session-check`, {
          method: "GET",
          headers: getAuthHeaders(),
          credentials: "include",
        });
        if (res.status === 401) {
          const body = await res.json().catch(() => null);
          if (body?.message) {
            sessionStorage.setItem("makaziflow_auth_notice", body.message);
          }
          logout();
        }
      } catch {}
    };

    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"];
    events.forEach((ev) => window.addEventListener(ev, onUserActivity, { passive: true }));
    window.addEventListener("focus", checkSessionValidity);
    const intervalId = setInterval(checkSessionValidity, CHECK_INTERVAL_MS);
    scheduleIdleTimer();

    return () => {
      if (idleTimerId) clearTimeout(idleTimerId);
      clearInterval(intervalId);
      events.forEach((ev) => window.removeEventListener(ev, onUserActivity));
      window.removeEventListener("focus", checkSessionValidity);
    };
  }, [user?._id, logout]);

  // Determine page title and icon for top bar
  const getHeaderInfo = () => {
    if (location === "/" || location === "/dashboard") {
      return { title: "Dashboard", Icon: LayoutGrid };
    }
    if (location === "/financials/invoices" || location.includes("tab=invoices")) {
      return { title: "Invoices", Icon: DollarSign };
    }
    if (location === "/financials/payments" || location === "/payments") {
      return { title: "Payments", Icon: DollarSign };
    }
    if (location === "/financials/expenses" || location === "/expenses") {
      return { title: "Expenses", Icon: DollarSign };
    }
    if (location.startsWith("/settings")) {
      const tab = new URLSearchParams(searchString).get("tab") || "";
      const tabNames = {
        general: "General",
        account: "Account Info",
        team: "Team",
        alerts: "Alerts",
        billing: "Billing",
        mpesa: "MPESA Transactions Status",
        documents: "Documents (beta)",
        templates: "Custom Message Template",
        custom_fields: "Custom Fields",
        audit: "Audit Trail",
        backup: "Backup"
      };
      if (tab === "documents") {
        return { title: "Documents (beta)", Icon: FileText };
      }
      if (tab === "mpesa") {
        return { title: "MPESA Transactions Status", Icon: CreditCard };
      }
      return { title: tabNames[tab] || "General", Icon: Settings };
    }
    if (location.startsWith("/documents")) {
      return { title: "Documents (beta)", Icon: FileText };
    }
    if (location.startsWith("/tenants")) {
      return { title: "Tenants", Icon: User };
    }
    if (location.startsWith("/units")) {
      return { title: "Units", Icon: Home };
    }
    if (location.startsWith("/properties")) {
      return { title: "Properties", Icon: Home };
    }
    if (location.startsWith("/utilities")) {
      return { title: "Utilities", Icon: Zap };
    }
    if (location.startsWith("/maintenance")) {
      return { title: "Maintenance", Icon: Wrench };
    }
    if (location.startsWith("/property-grouping")) {
      return { title: "Property Grouping", Icon: Home };
    }
    if (location.startsWith("/reports/statements")) {
      return { title: "Reports", Icon: BarChart2 };
    }
    if (location.startsWith("/reports/insights")) {
      return { title: "Insights", Icon: BarChart2 };
    }
    if (location.startsWith("/reports")) {
      return { title: "Reports", Icon: BarChart2 };
    }
    if (location.startsWith("/reminders")) {
      return { title: "Communication", Icon: Mail };
    }
    if (location.startsWith("/billing")) {
      return { title: "Billing & Subscription", Icon: CreditCard };
    }
    if (location.startsWith("/super-admin")) {
      return { title: "Super Admin Control", Icon: ShieldCheck };
    }
    return { title: "Dashboard", Icon: LayoutGrid };
  };

  const { title: headerTitle, Icon: HeaderIcon } = getHeaderInfo();

  const quickWorkspaces = [
    { id: "dashboard", label: "Overview", desc: "Portfolio KPIs & arrears", path: "/dashboard", icon: LayoutGrid },
    { id: "financials", label: "Financials", desc: "Invoices, payments & expenses", path: "/financials/payments", icon: CreditCard },
    { id: "properties", label: "Properties", desc: "Buildings, units & utilities", path: "/properties", icon: Building2 },
    { id: "tenants", label: "Tenants", desc: "Profiles & lease agreements", path: "/tenants", icon: Users },
    { id: "reports", label: "Reports", desc: "Statements & insights", path: "/reports/statements", icon: BarChart2 }
  ];

  const activeQuickWorkspace =
    quickWorkspaces.find((w) =>
      w.id === "dashboard"
        ? location === "/" || location === "/dashboard"
        : location.startsWith(w.path.split("/").slice(0, 2).join("/"))
    ) || quickWorkspaces[0];

  return (
    <div className="msimamizi-theme h-screen w-screen overflow-hidden bg-[#F5F7F9] text-[#344054] flex font-sans antialiased">
      {/* Mobile Sidebar Sheet */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetContent side="left" className="p-0 w-64 border-r border-[#EAECF0] bg-white">
          <SidebarNavigation
            onClose={() => setIsMobileOpen(false)}
            onOpenModal={(modal) => setActiveModal(modal)}
          />
        </SheetContent>
      </Sheet>

      {/* Desktop Fixed Left Sidebar: toggles between w-64 (full) and w-18 (mini icon rail) */}
      <aside
        className={cn(
          "hidden md:block shrink-0 h-screen select-none transition-all duration-300 ease-out bg-white",
          isDesktopCollapsed ? "w-18" : "w-64"
        )}
      >
        <div className="w-full h-full overflow-hidden">
          <SidebarNavigation
            isCollapsed={isDesktopCollapsed}
            onOpenModal={(modal) => setActiveModal(modal)}
          />
        </div>
      </aside>

      {/* Main Content Area with Clean White Msimamizi-Style Header */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden transition-all duration-300">
        {/* Global Active / Scheduled Maintenance Notice Banner */}
        <MaintenanceBanner variant="app" />

        <header className="h-14 bg-white border-b border-[#EAECF0] px-4 md:px-6 flex items-center justify-between gap-3 shrink-0 z-20">
          <div className="flex items-center gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 768) {
                  setIsMobileOpen((prev) => !prev);
                } else {
                  setIsDesktopCollapsed((prev) => !prev);
                }
              }}
              className="p-2 -ml-1.5 text-[#667085] hover:text-[#168F83] rounded-xl hover:bg-[#E7F7F4] cursor-pointer transition-colors shrink-0"
              title={isDesktopCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              aria-label="Toggle Navigation Sidebar"
            >
              {isDesktopCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
            <div className="h-5 w-px bg-[#EAECF0] hidden sm:block" />
            <div className="flex items-center gap-2.5 text-xs sm:text-sm whitespace-nowrap min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#E7F7F4] text-[#168F83] flex items-center justify-center shrink-0">
                <HeaderIcon className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-[#101828] truncate">{headerTitle}</span>
            </div>
          </div>

          {/* Center Search Input (Responsive Global Search Bar) */}
          <div className="hidden md:flex flex-1 items-center justify-center min-w-0 px-2">
            <GlobalSearchBar onOpenModal={(modal) => setActiveModal(modal)} />
          </div>

          {/* Right: Quick Module Switcher & User Profile Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <div ref={switcherRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen((v) => !v);
                  setAccountOpen(false);
                }}
                aria-expanded={switcherOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#E7F7F4] hover:bg-[#D5F0EB] text-[#168F83] border border-[#168F83]/20 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">{activeQuickWorkspace.label}</span>
                <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", switcherOpen && "rotate-180")} />
              </button>

              {switcherOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-68 bg-white border border-[#EAECF0] rounded-2xl shadow-xl z-50 p-3 space-y-1 text-xs"
                >
                  <p className="px-2 pt-0.5 pb-1 text-[10px] font-bold uppercase tracking-[0.09em] text-[#98A2B3]">
                    Switch Module
                  </p>
                  {quickWorkspaces.map((ws) => {
                    const isCurrent = ws.id === activeQuickWorkspace.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSwitcherOpen(false);
                          setLocation(ws.path);
                        }}
                        className={cn(
                          "w-full text-left flex items-center gap-3 px-2.5 py-2 rounded-xl transition-colors cursor-pointer",
                          isCurrent ? "bg-[#E7F7F4]" : "hover:bg-[#F5F7F9]"
                        )}
                      >
                        <div
                          className={cn(
                            "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                            isCurrent ? "bg-[#168F83] text-white" : "bg-[#E7F7F4] text-[#168F83]"
                          )}
                        >
                          <ws.icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[#101828] truncate">{ws.label}</p>
                          <p className="text-[11px] text-[#667085] truncate">
                            {isCurrent ? "You are here" : ws.desc}
                          </p>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-[#168F83] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((v) => !v);
                  setSwitcherOpen(false);
                }}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 bg-[#F5F7F9] hover:bg-[#E7F7F4]/70 border border-[#EAECF0] rounded-full pl-1.5 pr-3 py-1 cursor-pointer transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/25 flex items-center justify-center text-[11px] font-bold shrink-0">
                  {userInitials}
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-[#344054] max-w-36 truncate">
                  {user?.name || user?.companyName || "Account"}
                </span>
                <ChevronDown className={cn("w-3.5 h-3.5 text-[#667085] transition-transform", accountOpen && "rotate-180")} />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 bg-white border border-[#EAECF0] rounded-2xl shadow-xl z-50 p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#EAECF0]">
                    <div className="w-9 h-9 rounded-full bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/25 flex items-center justify-center text-xs font-bold shrink-0">
                      {userInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[#101828] truncate">
                        {user?.name || user?.companyName || "Account"}
                      </p>
                      {user?.email && (
                        <p className="text-[11px] text-[#667085] truncate">{user.email}</p>
                      )}
                      <span className="inline-flex mt-1 items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F7F4] text-[#168F83]">
                        {userRoleLabel}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      setLocation("/settings");
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#344054] hover:bg-[#F5F7F9] hover:text-[#168F83] font-medium transition cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Account Settings
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Support Impersonation Top Banner */}
        {user?.isImpersonation && (
          <div className="bg-linear-to-r from-rose-700 via-red-600 to-amber-600 text-white text-xs px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-sm shrink-0 z-20 border-b border-rose-400/40">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-black/25 text-white px-2 py-0.5 rounded font-extrabold uppercase text-[10px] tracking-wider border border-white/25">
                IMPERSONATING
              </span>
              <span className="font-semibold text-[11px] sm:text-xs">
                {user.name || user.email}
              </span>
              <span className="text-white/90 text-[11px]">
                (Logged by {user.impersonatorName || "Msimamizi Admin"}{user.impersonationReason ? ` · ${user.impersonationReason}` : ""})
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await fetch(`${API_URL}/auth/impersonation/end`, {
                    method: "POST",
                    headers: getAuthHeaders(),
                    credentials: "include"
                  });
                } catch {
                  // Best-effort audit close
                }
                const prev = sessionStorage.getItem("makaziflow_pre_impersonation_user");
                sessionStorage.removeItem("makaziflow_pre_impersonation_user");
                if (prev) {
                  localStorage.setItem("rental_user", prev);
                  window.location.href = "/";
                } else {
                  await logout();
                  window.close();
                }
              }}
              className="bg-white text-rose-700 hover:bg-rose-50 px-3 py-1 rounded-md font-bold text-[11px] shadow-xs cursor-pointer shrink-0"
            >
              Exit Session
            </button>
          </div>
        )}

        {/* Subscription Past-Due / Read-Only Lockout Banner */}
        {(isPastDueSub || isLockedSub) && (
          <div
            className={cn(
              "text-white text-xs px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-xs shrink-0 z-10 border-b",
              isLockedSub
                ? "bg-linear-to-r from-rose-700 to-red-700 border-rose-500/40"
                : "bg-linear-to-r from-amber-600 to-orange-600 border-amber-400/40"
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-black/25 px-2 py-0.5 rounded font-extrabold uppercase text-[10px] tracking-wider border border-white/20">
                {isLockedSub ? "Read-Only Mode" : "Subscription Past Due"}
              </span>
              <span className="text-white/95 text-[11px] sm:text-xs">
                {isLockedSub
                  ? "Your MakaziFlow subscription is expired/suspended. You can view records, but adding tenants, receipts, and M-Pesa STK pushes are paused until renewal."
                  : "Your subscription is in its grace period. Renew now to avoid automatic Read-Only lockout."}
              </span>
            </div>
            <Link
              href="/billing"
              className="bg-white text-slate-900 hover:bg-slate-100 px-3 py-1 rounded-md font-bold text-[11px] shadow-xs shrink-0"
            >
              Renew Subscription
            </Link>
          </div>
        )}

        {/* Demo Mode Top Banner (MakaziFlow sample mode) */}
        {(user?.isDemoMode || localStorage.getItem("dwello_demo_mode") === "true") && (
          <div className="bg-linear-to-r from-teal-700 via-teal-600 to-emerald-700 text-white text-xs px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-xs shrink-0 z-10 border-b border-teal-500/30 animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <span className="bg-white/20 text-white px-2 py-0.5 rounded font-extrabold uppercase text-[10px] tracking-wider border border-white/20">
                Demo Mode Active
              </span>
              <span className="text-white/95 text-[11px] sm:text-xs">
                You are exploring MakaziFlow with sample Kenyan properties, tenants & M-Pesa records. Test any feature!
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm("Exit Demo Mode and return to your Live workspace? Only sample demo data will be cleared; your real properties, tenants, and payments remain safe.")) return;
                  try {
                    await api.clearDemoMode();
                    localStorage.setItem("dwello_demo_mode", "false");
                    const stored = localStorage.getItem("rental_user");
                    if (stored) {
                      const parsed = JSON.parse(stored);
                      parsed.isDemoMode = false;
                      localStorage.setItem("rental_user", JSON.stringify(parsed));
                    }
                    queryClient.invalidateQueries();
                    window.location.reload();
                  } catch (err) {
                    console.error(err);
                  }
                }}
                className="bg-white text-teal-800 hover:bg-slate-100 font-bold px-3 py-1 rounded text-[11px] shadow-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <Zap className="w-3 h-3 text-teal-600" />
                <span>Exit Demo Mode (Return to Live)</span>
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Page Body */}
        <main ref={mainRef} className="flex-1 overflow-y-auto px-4 py-5 md:px-7 md:py-6 lg:px-8 bg-[#F5F7F9] flex flex-col justify-between">
          <div className="flex-1 max-w-360 w-full mx-auto">
            {children}
          </div>
          <footer className="mt-10 pt-4 border-t border-[#EAECF0] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#98A2B3] max-w-360 w-full mx-auto">
            <span>© {new Date().getFullYear()} MakaziFlow. All rights reserved.</span>
            <span>Smart Property &amp; Rental Management</span>
          </footer>
        </main>
      </div>

      {/* Global Action Modals triggered from Nav */}
      <ActionModals
        modalType={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}

