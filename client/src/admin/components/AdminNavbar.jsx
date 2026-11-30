import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_NAV_ITEMS } from "./AdminSidebar";
import { adminHref } from "../utils/msimamiziMode";
import { adminService } from "../services/adminService";
import { Input } from "@/components/ui/input";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Power,
  ShieldCheck,
  ChevronRight,
  Search,
  Bell,
  Users,
  Building2,
  CreditCard,
  LifeBuoy,
  BookOpen,
  Briefcase,
  X
} from "lucide-react";

export default function AdminNavbar({
  user,
  isDesktopCollapsed,
  onToggleSidebar,
  onLogout
}) {
  const [location, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(searchTerm.trim()), 260);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const { data: searchResults } = useQuery({
    queryKey: ["admin-global-search", debouncedQ],
    queryFn: () => adminService.globalSearch(debouncedQ),
    enabled: debouncedQ.length >= 2
  });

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

  const HeaderIcon = activeItem.icon || ShieldCheck;
  const usersBase = adminHref("/users");
  const propsBase = adminHref("/properties");
  const paymentsBase = adminHref("/payments");
  const isUserDetail = location.startsWith(`${usersBase}/`) && location.length > usersBase.length + 1;
  const isPropDetail = location.startsWith(`${propsBase}/`) && location.length > propsBase.length + 1;
  const isPayDetail = location.startsWith(`${paymentsBase}/`) && location.length > paymentsBase.length + 1;

  return (
    <header className="h-14 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/85 dark:border-slate-800/80 px-4 md:px-6 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: Sidebar Toggle & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 -ml-1.5 text-slate-500 hover:text-[#0B2228] dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
          title={isDesktopCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          aria-label="Toggle Admin Sidebar"
        >
          {isDesktopCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>

        <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-semibold text-xs sm:text-sm truncate">
          <div className="w-7 h-7 rounded-lg bg-[#059669]/10 text-[#059669] flex items-center justify-center shrink-0">
            <HeaderIcon className="w-3.5 h-3.5" />
          </div>
          {isUserDetail ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate">
              <button
                type="button"
                onClick={() => setLocation(usersBase)}
                className="text-slate-500 hover:text-[#0B2228] dark:hover:text-white transition cursor-pointer"
              >
                Landlords &amp; Users
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-bold text-[#0B2228] dark:text-white">Landlord Profile</span>
            </nav>
          ) : isPropDetail ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate">
              <button
                type="button"
                onClick={() => setLocation(propsBase)}
                className="text-slate-500 hover:text-[#0B2228] dark:hover:text-white transition cursor-pointer"
              >
                Properties
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-bold text-[#0B2228] dark:text-white">Property &amp; Tenants</span>
            </nav>
          ) : isPayDetail ? (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 truncate">
              <button
                type="button"
                onClick={() => setLocation(paymentsBase)}
                className="text-slate-500 hover:text-[#0B2228] dark:hover:text-white transition cursor-pointer"
              >
                Financial Recon
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-bold text-[#0B2228] dark:text-white">Transaction Detail</span>
            </nav>
          ) : (
            <div className="flex items-center gap-2 truncate">
              <span className="truncate font-bold text-[#0B2228] dark:text-white">{activeItem.label}</span>
              <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                <span className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-pulse" />
                Live
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Center: Command Search Palette (Ctrl+K) */}
      <div ref={searchRef} className="relative hidden md:block w-80 lg:w-105">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        <Input
          ref={searchInputRef}
          value={searchTerm}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setSearchOpen(true);
          }}
          placeholder="Search landlords, properties, refs, tickets..."
          className="pl-8 pr-16 h-9 text-xs rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 focus-visible:bg-white dark:focus-visible:bg-slate-900 transition-colors"
        />
        {searchTerm ? (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setDebouncedQ("");
            }}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 top-2 hidden lg:inline-flex h-5 select-none items-center gap-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 font-mono text-[10px] font-medium text-slate-400">
            Ctrl K
          </kbd>
        )}

        {searchOpen && debouncedQ.length >= 2 && searchResults && (
          <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl max-h-96 overflow-y-auto z-50 p-2.5 space-y-2.5 text-xs">
            {(searchResults.users || []).length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-[#00a99d]" /> Landlords &amp; Users
                </p>
                {searchResults.users.map((u) => (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setLocation(adminHref(`/users/${u._id}`));
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-semibold truncate text-slate-900 dark:text-white">{u.name}</span>
                    <span className="text-[11px] text-slate-500 truncate ml-2">{u.email}</span>
                  </button>
                ))}
              </div>
            )}
            {(searchResults.properties || []).length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Building2 className="w-3 h-3 text-[#00a99d]" /> Properties
                </p>
                {searchResults.properties.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setLocation(adminHref(`/properties/${p._id}`));
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-semibold truncate text-slate-900 dark:text-white">{p.name}</span>
                    <span className="text-[11px] text-slate-500 truncate ml-2">{p.location}</span>
                  </button>
                ))}
              </div>
            )}
            {(searchResults.transactions || []).length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <CreditCard className="w-3 h-3 text-[#00a99d]" /> Transactions
                </p>
                {searchResults.transactions.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setLocation(adminHref(`/payments/${t._id}`));
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-mono font-semibold truncate text-slate-900 dark:text-white">{t.internalTransactionId}</span>
                    <span className="text-[11px] text-[#00a99d] font-bold ml-2 shrink-0">
                      KES {Number(t.amountPaid || t.amount || 0).toLocaleString()} ({t.status})
                    </span>
                  </button>
                ))}
              </div>
            )}
            {(searchResults.tickets || []).length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <LifeBuoy className="w-3 h-3 text-[#00a99d]" /> Support &amp; Contacts
                </p>
                {searchResults.tickets.map((tk) => (
                  <button
                    key={tk._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setLocation(adminHref(`/support/${tk._id}`));
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-semibold truncate text-slate-900 dark:text-white">
                      {tk.ticketNumber} · {tk.subject}
                    </span>
                    <span className="text-[10.5px] text-slate-500 uppercase ml-2 shrink-0">{tk.status}</span>
                  </button>
                ))}
              </div>
            )}
            {(searchResults.blogs || []).length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <BookOpen className="w-3 h-3 text-[#00a99d]" /> Blog Articles
                </p>
                {searchResults.blogs.map((b) => (
                  <button
                    key={b._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setLocation(adminHref("/blogs"));
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-semibold truncate text-slate-900 dark:text-white">{b.title}</span>
                    <span className="text-[10.5px] text-slate-500 uppercase ml-2 shrink-0">{b.status}</span>
                  </button>
                ))}
              </div>
            )}
            {(searchResults.projects || []).length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Briefcase className="w-3 h-3 text-[#00a99d]" /> Projects Portfolio
                </p>
                {searchResults.projects.map((pr) => (
                  <button
                    key={pr._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setLocation(adminHref("/projects"));
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-semibold truncate text-slate-900 dark:text-white">{pr.title}</span>
                    <span className="text-[10.5px] text-[#00a99d] uppercase ml-2 shrink-0">{pr.status}</span>
                  </button>
                ))}
              </div>
            )}
            {!searchResults.users?.length &&
              !searchResults.properties?.length &&
              !searchResults.transactions?.length &&
              !searchResults.tickets?.length &&
              !searchResults.blogs?.length &&
              !searchResults.projects?.length && (
                <p className="text-center text-slate-400 py-4">No matching platform records.</p>
              )}
          </div>
        )}
      </div>

      {/* Right: Alert Centre & Session Controls */}
      <div className="flex items-center gap-2.5">
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            className="relative p-2 text-slate-600 hover:text-[#0d2240] dark:text-slate-300 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer transition-all"
            title="Platform Alert Centre"
            aria-label="Platform Alert Centre"
          >
            <Bell className="w-4 h-4" />
            {urgentCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4.25 h-4.25 px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                {urgentCount > 99 ? "99+" : urgentCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <p className="font-bold text-[#0d2240] dark:text-white">Notification &amp; Alert Centre</p>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                  {urgentCount} urgent
                </span>
              </div>
              {[
                { label: "Subscriptions expiring (14d)", count: alerts.expiringSubscriptionsCount || 0, href: "/subscriptions" },
                { label: "Unmatched gateway callbacks", count: alerts.unmatchedCallbacksCount || 0, href: "/payments?tab=callbacks" },
                { label: "Failed eTIMS submissions", count: alerts.failedEtimsCount || 0, href: "/payments?tab=etims" },
                { label: "Open support tickets", count: alerts.openSupportTicketsCount || 0, href: "/support" },
                { label: "Failed payments (24h)", count: alerts.failedPayments24h || 0, href: "/payments?tab=reconciliation" }
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setLocation(adminHref(item.href));
                  }}
                  className="w-full text-left flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{item.label}</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full text-[10.5px] tabular-nums ${item.count > 0 ? "bg-rose-100 text-rose-700" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                      }`}
                  >
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/85 dark:border-slate-700/80 text-[11px] font-semibold text-[#0B2228] dark:text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
          <span className="max-w-35 truncate">{user?.name || "Super Admin"}</span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 font-medium transition cursor-pointer"
        >
          <Power className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
