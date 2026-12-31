import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_NAV_GROUPS, ADMIN_NAV_ITEMS } from "./AdminSidebar";
import { adminHref } from "../utils/msimamiziMode";
import { adminService } from "../services/adminService";
import { Input } from "@/components/ui/input";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Power,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Search,
  Bell,
  Users,
  Building2,
  CreditCard,
  LifeBuoy,
  BookOpen,
  Briefcase,
  X,
  Loader2,
  LayoutGrid,
  Settings,
  Check,
  Clock,
  ArrowRight,
  Layers
} from "lucide-react";

const RECENT_SEARCHES_KEY = "msimamizi_recent_searches";

const WORKSPACE_SWITCH_ITEMS = [
  {
    id: "command",
    label: "Command",
    description: "Platform Overview",
    path: "/",
    icon: LayoutGrid,
    permission: "can_view_dashboard",
    matchPrefixes: ["/"]
  },
  {
    id: "customer-ops",
    label: "Customer Ops",
    description: "Landlords & Properties",
    path: "/users",
    icon: Users,
    permission: "can_manage_users",
    matchPrefixes: ["/users", "/properties", "/tenants"]
  },
  {
    id: "finance",
    label: "Finance & Billing",
    description: "Payments & Subscriptions",
    path: "/payments",
    icon: CreditCard,
    permission: "can_view_transactions",
    matchPrefixes: ["/payments", "/subscriptions", "/reports", "/wallets"]
  },
  {
    id: "support",
    label: "Support & Outreach",
    description: "Tickets & Broadcasts",
    path: "/support",
    icon: LifeBuoy,
    permission: "can_manage_support",
    matchPrefixes: ["/support", "/broadcasts"]
  },
  {
    id: "trust",
    label: "Platform & Trust",
    description: "Team, Audit & Health",
    path: "/settings",
    icon: ShieldCheck,
    permission: "can_manage_settings",
    matchPrefixes: ["/settings", "/team", "/activity", "/system-health", "/blogs", "/projects"]
  }
];

function readRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export default function AdminNavbar({
  user,
  adminRole,
  hasPermission,
  isDesktopCollapsed,
  onToggleSidebar,
  onLogout
}) {
  const [location, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const switcherRef = useRef(null);
  const notifRef = useRef(null);
  const accountRef = useRef(null);

  const canSee = (perm) => (typeof hasPermission === "function" ? hasPermission(perm) : true);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(searchTerm.trim()), 260);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (switcherRef.current && !switcherRef.current.contains(e.target)) setSwitcherOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (accountRef.current && !accountRef.current.contains(e.target)) setAccountOpen(false);
    };
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        if (window.innerWidth < 768) {
          setMobileSearchOpen(true);
          setTimeout(() => mobileSearchInputRef.current?.focus(), 0);
        } else {
          searchInputRef.current?.focus();
        }
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileSearchOpen(false);
        setSwitcherOpen(false);
        setNotifOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const { data: searchResults, isFetching: isSearching, isError: isSearchError } = useQuery({
    queryKey: ["admin-global-search", debouncedQ],
    queryFn: () => adminService.globalSearch(debouncedQ),
    enabled: debouncedQ.length >= 2
  });

  const saveRecentSearch = (term) => {
    const clean = String(term || "").trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(true);
    if (trimmed.length >= 2) {
      saveRecentSearch(trimmed);
      setDebouncedQ(trimmed);
    } else {
      (mobileSearchOpen ? mobileSearchInputRef : searchInputRef).current?.focus();
    }
  };

  const navigateFromSearch = (targetPath) => {
    saveRecentSearch(searchTerm);
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setLocation(adminHref(targetPath));
  };

  const roleLabel =
    adminRole?.name ||
    (user?.role === "SUPER_ADMIN" || user?.role === "superadmin" ? "Super Admin" : user?.role || "Administrator");

  const { data: sysHealth } = useQuery({
    queryKey: ["admin-navbar-alerts"],
    queryFn: adminService.getSystemHealth,
    refetchInterval: 60_000,
    staleTime: 30_000
  });

  const alerts = sysHealth?.alerts || {};
  const urgentCount =
    Number(alerts.unmatchedCallbacksCount || 0) +
    Number(alerts.failedEtimsCount || 0) +
    Number(alerts.expiringSubscriptionsCount || 0) +
    Number(alerts.openSupportTicketsCount || 0);

  const activeItem =
    ADMIN_NAV_ITEMS.find((i) => {
      const targetHref = adminHref(i.path);
      return i.path === "/"
        ? location === targetHref || location === `${targetHref}/`
        : location === targetHref || location.startsWith(`${targetHref}/`);
    }) || ADMIN_NAV_ITEMS[0];

  const activeGroup =
    ADMIN_NAV_GROUPS.find((g) =>
      g.items.some((it) =>
        it.children ? it.children.some((c) => c.id === activeItem.id) : it.id === activeItem.id
      )
    )?.group || "Command";

  const HeaderIcon = activeItem.icon || ShieldCheck;
  const usersBase = adminHref("/users");
  const propsBase = adminHref("/properties");
  const paymentsBase = adminHref("/payments");
  const isUserDetail = location.startsWith(`${usersBase}/`) && location.length > usersBase.length + 1;
  const isPropDetail = location.startsWith(`${propsBase}/`) && location.length > propsBase.length + 1;
  const isPayDetail = location.startsWith(`${paymentsBase}/`) && location.length > paymentsBase.length + 1;

  const allowedWorkspaces = WORKSPACE_SWITCH_ITEMS.filter((w) => canSee(w.permission));
  const cleanLoc = String(location || "/").replace(/^\/msimamizi/, "") || "/";
  const activeWorkspace =
    allowedWorkspaces.find((w) =>
      w.id === "command"
        ? cleanLoc === "/"
        : w.matchPrefixes.some((prefix) => cleanLoc === prefix || cleanLoc.startsWith(`${prefix}/`))
    ) || allowedWorkspaces[0] || WORKSPACE_SWITCH_ITEMS[0];

  const allowedQuickLinks = ADMIN_NAV_ITEMS.filter((item) => canSee(item.permission)).slice(0, 5);
  const filteredUsers = canSee("can_manage_users") ? searchResults?.users || [] : [];
  const filteredProps = canSee("can_manage_users") ? searchResults?.properties || [] : [];
  const filteredTxns = canSee("can_view_transactions") ? searchResults?.transactions || [] : [];
  const filteredTickets = canSee("can_manage_support") ? searchResults?.tickets || [] : [];
  const filteredBlogs = canSee("can_manage_content") ? searchResults?.blogs || [] : [];
  const filteredProjects = canSee("can_manage_content") ? searchResults?.projects || [] : [];
  const hasAnySearchResults =
    filteredUsers.length > 0 ||
    filteredProps.length > 0 ||
    filteredTxns.length > 0 ||
    filteredTickets.length > 0 ||
    filteredBlogs.length > 0 ||
    filteredProjects.length > 0;

  return (
    <header className="relative h-14 bg-white border-b border-[#EAECF0] px-4 md:px-6 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: Sidebar Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 -ml-1.5 text-[#667085] hover:text-[#168F83] rounded-xl hover:bg-[#E7F7F4] cursor-pointer transition-colors"
          title={isDesktopCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          aria-label="Toggle Admin Sidebar"
        >
          {isDesktopCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>

        <div className="h-5 w-px bg-[#EAECF0] hidden sm:block" />

        <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#E7F7F4] text-[#168F83] flex items-center justify-center shrink-0">
            <HeaderIcon className="w-3.5 h-3.5" />
          </div>
          {isUserDetail ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate">
              <button
                type="button"
                onClick={() => setLocation(usersBase)}
                className="text-[#667085] hover:text-[#168F83] transition cursor-pointer font-medium"
              >
                Landlords &amp; Users
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
              <span className="truncate font-semibold text-[#101828]">Landlord Profile</span>
            </nav>
          ) : isPropDetail ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate">
              <button
                type="button"
                onClick={() => setLocation(propsBase)}
                className="text-[#667085] hover:text-[#168F83] transition cursor-pointer font-medium"
              >
                Properties
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
              <span className="truncate font-semibold text-[#101828]">Property &amp; Tenants</span>
            </nav>
          ) : isPayDetail ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate">
              <button
                type="button"
                onClick={() => setLocation(paymentsBase)}
                className="text-[#667085] hover:text-[#168F83] transition cursor-pointer font-medium"
              >
                Financial Recon
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
              <span className="truncate font-semibold text-[#101828]">Transaction Detail</span>
            </nav>
          ) : (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate">
              <span className="hidden xl:inline text-[#98A2B3] font-medium">{activeGroup}</span>
              <ChevronRight className="hidden xl:inline w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
              <span className="truncate font-semibold text-[#101828]">{activeItem.label}</span>
            </nav>
          )}
        </div>
      </div>

      {/* Center: Global Search (Ctrl+K) */}
      <div
        ref={searchRef}
        className={`${
          mobileSearchOpen
            ? "absolute inset-x-0 top-0 h-14 px-3 bg-white border-b border-[#EAECF0] flex items-center z-40"
            : "hidden md:block"
        } relative md:w-80 lg:w-105`}
      >
        <form onSubmit={handleSearchSubmit} className="relative w-full flex items-center">
          <button
            type="submit"
            aria-label="Search platform records"
            title="Search"
            className="absolute left-1.5 p-1.5 rounded-lg text-[#667085] hover:text-[#168F83] hover:bg-[#E7F7F4] cursor-pointer transition-colors"
          >
            {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#168F83]" /> : <Search className="w-3.5 h-3.5" />}
          </button>
          <Input
            ref={mobileSearchOpen ? mobileSearchInputRef : searchInputRef}
            value={searchTerm}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search landlords, properties, refs, tickets..."
            className="pl-9 pr-16 h-9 text-xs rounded-xl bg-[#F5F7F9] text-[#344054] placeholder:text-[#98A2B3] border-[#EAECF0] focus-visible:bg-white focus-visible:border-[#168F83] focus-visible:ring-[#168F83]/20 transition-colors"
          />
          {searchTerm || mobileSearchOpen ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchTerm("");
                setDebouncedQ("");
                if (mobileSearchOpen && !searchTerm) {
                  setMobileSearchOpen(false);
                  setSearchOpen(false);
                }
              }}
              className="absolute right-2.5 top-2.5 text-[#98A2B3] hover:text-[#344054] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-2 hidden lg:inline-flex h-5 select-none items-center gap-0.5 rounded-md border border-[#EAECF0] bg-white px-1.5 font-mono text-[10px] font-medium text-[#98A2B3]">
              Ctrl K
            </kbd>
          )}
        </form>

        {searchOpen && (
          <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#EAECF0] rounded-2xl shadow-xl max-h-96 overflow-y-auto z-50 p-2.5 space-y-2.5 text-xs">
            {debouncedQ.length < 2 ? (
              <div className="space-y-3 p-1">
                {recentSearches.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-[#168F83]" /> Recent Searches
                    </p>
                    <div className="flex flex-wrap gap-1.5 px-2 pt-1">
                      {recentSearches.map((recent) => (
                        <button
                          key={recent}
                          type="button"
                          onClick={() => {
                            setSearchTerm(recent);
                            setDebouncedQ(recent);
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#F5F7F9] hover:bg-[#E7F7F4] text-[#344054] hover:text-[#168F83] text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          {recent}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3]">
                    Quick Jump
                  </p>
                  <div className="space-y-0.5">
                    {allowedQuickLinks.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateFromSearch(item.path)}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E7F7F4]/60 text-[#344054] hover:text-[#168F83] flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <item.icon className="w-3.5 h-3.5 text-[#168F83]" />
                          {item.label}
                        </span>
                        <ArrowRight className="w-3 h-3 text-[#98A2B3]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : isSearching ? (
              <p className="text-center text-[#667085] py-5 flex items-center justify-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#168F83]" /> Searching platform records...
              </p>
            ) : isSearchError ? (
              <p className="text-center text-rose-600 py-5">Unable to complete search right now. Please try again.</p>
            ) : searchResults ? (
              <>
                {filteredUsers.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] flex items-center gap-1.5">
                      <Users className="w-3 h-3 text-[#168F83]" /> Landlords &amp; Users
                    </p>
                    {filteredUsers.map((u) => (
                      <button
                        key={u._id}
                        type="button"
                        onClick={() => navigateFromSearch(`/users/${u._id}`)}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E7F7F4]/60 flex justify-between items-center cursor-pointer transition-colors"
                      >
                        <span className="font-semibold truncate text-[#344054]">{u.name}</span>
                        <span className="text-[11px] text-[#667085] truncate ml-2">{u.email}</span>
                      </button>
                    ))}
                  </div>
                )}
                {filteredProps.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] flex items-center gap-1.5">
                      <Building2 className="w-3 h-3 text-[#168F83]" /> Properties
                    </p>
                    {filteredProps.map((p) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => navigateFromSearch(`/properties/${p._id}`)}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E7F7F4]/60 flex justify-between items-center cursor-pointer transition-colors"
                      >
                        <span className="font-semibold truncate text-[#344054]">{p.name}</span>
                        <span className="text-[11px] text-[#667085] truncate ml-2">{p.location}</span>
                      </button>
                    ))}
                  </div>
                )}
                {filteredTxns.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] flex items-center gap-1.5">
                      <CreditCard className="w-3 h-3 text-[#168F83]" /> Transactions
                    </p>
                    {filteredTxns.map((t) => (
                      <button
                        key={t._id}
                        type="button"
                        onClick={() => navigateFromSearch(`/payments/${t._id}`)}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E7F7F4]/60 flex justify-between items-center cursor-pointer transition-colors"
                      >
                        <span className="font-mono font-semibold truncate text-[#344054]">{t.internalTransactionId}</span>
                        <span className="text-[11px] text-[#168F83] font-bold ml-2 shrink-0">
                          KES {Number(t.amountPaid || t.amount || 0).toLocaleString()} ({t.status})
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {filteredTickets.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] flex items-center gap-1.5">
                      <LifeBuoy className="w-3 h-3 text-[#168F83]" /> Support &amp; Contacts
                    </p>
                    {filteredTickets.map((tk) => (
                      <button
                        key={tk._id}
                        type="button"
                        onClick={() => navigateFromSearch(`/support/${tk._id}`)}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E7F7F4]/60 flex justify-between items-center cursor-pointer transition-colors"
                      >
                        <span className="font-semibold truncate text-[#344054]">
                          {tk.ticketNumber} · {tk.subject}
                        </span>
                        <span className="text-[10.5px] text-[#667085] uppercase ml-2 shrink-0">{tk.status}</span>
                      </button>
                    ))}
                  </div>
                )}
                {filteredBlogs.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] flex items-center gap-1.5">
                      <BookOpen className="w-3 h-3 text-[#168F83]" /> Blog Articles
                    </p>
                    {filteredBlogs.map((b) => (
                      <button
                        key={b._id}
                        type="button"
                        onClick={() => navigateFromSearch("/blogs")}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E7F7F4]/60 flex justify-between items-center cursor-pointer transition-colors"
                      >
                        <span className="font-semibold truncate text-[#344054]">{b.title}</span>
                        <span className="text-[10.5px] text-[#667085] uppercase ml-2 shrink-0">{b.status}</span>
                      </button>
                    ))}
                  </div>
                )}
                {filteredProjects.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#98A2B3] flex items-center gap-1.5">
                      <Briefcase className="w-3 h-3 text-[#168F83]" /> Projects Portfolio
                    </p>
                    {filteredProjects.map((pr) => (
                      <button
                        key={pr._id}
                        type="button"
                        onClick={() => navigateFromSearch("/projects")}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#E7F7F4]/60 flex justify-between items-center cursor-pointer transition-colors"
                      >
                        <span className="font-semibold truncate text-[#344054]">{pr.title}</span>
                        <span className="text-[10.5px] text-[#168F83] uppercase ml-2 shrink-0">{pr.status}</span>
                      </button>
                    ))}
                  </div>
                )}
                {!hasAnySearchResults && (
                  <p className="text-center text-[#98A2B3] py-5">No matching platform records.</p>
                )}
              </>
            ) : null}
          </div>
        )}
      </div>

      {/* Right: Workspace Switcher, Search (mobile), Alert Centre & Profile Menu */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMobileSearchOpen(true);
            setSearchOpen(true);
            setTimeout(() => mobileSearchInputRef.current?.focus(), 0);
          }}
          className="md:hidden p-2 text-[#667085] hover:text-[#168F83] rounded-xl hover:bg-[#E7F7F4] cursor-pointer transition-colors"
          aria-label="Open search"
          title="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Workspace / Module Switcher (Msimamizi teal/mint style) */}
        {allowedWorkspaces.length > 0 && (
          <div ref={switcherRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setSwitcherOpen((v) => !v);
                setNotifOpen(false);
                setAccountOpen(false);
              }}
              aria-expanded={switcherOpen}
              aria-haspopup="menu"
              className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#E7F7F4] hover:bg-[#D5F0EB] text-[#168F83] border border-[#168F83]/20 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline max-w-28 truncate">{activeWorkspace.label}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${switcherOpen ? "rotate-180" : ""}`} />
            </button>

            {switcherOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 bg-white border border-[#EAECF0] rounded-2xl shadow-xl z-50 p-3 space-y-1.5 text-xs"
              >
                <p className="px-2 pt-0.5 pb-1 text-[10px] font-bold uppercase tracking-[0.09em] text-[#98A2B3]">
                  Switch Workspace
                </p>
                {allowedWorkspaces.map((ws) => {
                  const isCurrent = ws.id === activeWorkspace.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSwitcherOpen(false);
                        setLocation(adminHref(ws.path));
                      }}
                      className={`w-full text-left flex items-center gap-3 px-2.5 py-2 rounded-xl transition-colors cursor-pointer ${
                        isCurrent ? "bg-[#E7F7F4]" : "hover:bg-[#F5F7F9]"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isCurrent ? "bg-[#168F83] text-white" : "bg-[#E7F7F4] text-[#168F83]"
                        }`}
                      >
                        <ws.icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#101828] truncate">{ws.label}</p>
                        <p className="text-[11px] text-[#667085] truncate">
                          {isCurrent ? "You are here" : ws.description}
                        </p>
                      </div>
                      {isCurrent && <Check className="w-4 h-4 text-[#168F83] shrink-0" />}
                    </button>
                  );
                })}
                <div className="pt-1.5 mt-1 border-t border-[#EAECF0]">
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      setLocation(adminHref("/"));
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11.5px] font-semibold text-[#168F83] hover:bg-[#E7F7F4]/60 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>Open command overview</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notification & Alert Centre */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setSwitcherOpen(false);
              setAccountOpen(false);
            }}
            className="relative p-2 text-[#667085] hover:text-[#168F83] rounded-xl hover:bg-[#E7F7F4] border border-transparent hover:border-[#168F83]/20 cursor-pointer transition-all"
            title="Platform Alert Centre"
            aria-label="Platform Alert Centre"
          >
            <Bell className="w-4 h-4" />
            {urgentCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4.25 h-4.25 px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-bold flex items-center justify-center ring-2 ring-white">
                {urgentCount > 99 ? "99+" : urgentCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-[#EAECF0] rounded-2xl shadow-xl z-50 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-[#EAECF0] pb-2">
                <p className="font-bold text-[#101828]">Notification &amp; Alert Centre</p>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E7F7F4] text-[#168F83]">
                  {urgentCount} urgent
                </span>
              </div>
              {[
                { label: "Subscriptions expiring (14d)", count: alerts.expiringSubscriptionsCount || 0, href: "/subscriptions", perm: "can_manage_subscriptions" },
                { label: "Unmatched gateway callbacks", count: alerts.unmatchedCallbacksCount || 0, href: "/payments?tab=callbacks", perm: "can_view_transactions" },
                { label: "Failed eTIMS submissions", count: alerts.failedEtimsCount || 0, href: "/payments?tab=etims", perm: "can_view_transactions" },
                { label: "Open support tickets", count: alerts.openSupportTicketsCount || 0, href: "/support", perm: "can_manage_support" },
                { label: "Failed payments (24h)", count: alerts.failedPayments24h || 0, href: "/payments?tab=reconciliation", perm: "can_view_transactions" }
              ]
                .filter((item) => canSee(item.perm))
                .map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setLocation(adminHref(item.href));
                    }}
                    className="w-full text-left flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F5F7F9] cursor-pointer transition-colors"
                  >
                    <span className="text-[#344054] font-medium">{item.label}</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-full text-[10.5px] tabular-nums ${
                        item.count > 0 ? "bg-rose-100 text-rose-700" : "bg-[#F5F7F9] text-[#667085]"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Account & Profile Dropdown */}
        <div ref={accountRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setAccountOpen((v) => !v);
              setSwitcherOpen(false);
              setNotifOpen(false);
            }}
            aria-expanded={accountOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 bg-[#F5F7F9] hover:bg-[#E7F7F4]/70 border border-[#EAECF0] rounded-full pl-1.5 pr-3 py-1 cursor-pointer transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-[#344054] max-w-36 truncate">
              {user?.name || "Super Admin"}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-[#667085] transition-transform ${accountOpen ? "rotate-180" : ""}`} />
          </button>

          {accountOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 bg-white border border-[#EAECF0] rounded-2xl shadow-xl z-50 p-3 space-y-2 text-xs"
            >
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#EAECF0]">
                <div className="w-9 h-9 rounded-full bg-[#E7F7F4] text-[#168F83] border border-[#168F83]/25 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#101828] truncate">{user?.name || "Super Admin"}</p>
                  {user?.email && (
                    <p className="text-[11px] text-[#667085] truncate">{user.email}</p>
                  )}
                  <span className="inline-flex mt-1 items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E7F7F4] text-[#168F83]">
                    {roleLabel}
                  </span>
                </div>
              </div>

              {canSee("can_manage_settings") && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false);
                    setLocation(adminHref("/settings"));
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#344054] hover:bg-[#F5F7F9] hover:text-[#168F83] font-medium transition cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Account &amp; Platform Settings
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountOpen(false);
                  onLogout();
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
  );
}
