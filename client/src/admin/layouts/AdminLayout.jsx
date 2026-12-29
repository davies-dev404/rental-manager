import React, { useState, useEffect, useRef } from "react";
import { Redirect, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ShieldAlert, Loader2 } from "lucide-react";
import AdminSidebar, { getRequiredPermissionForAdminPath } from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { useAdminAuth } from "../hooks/useAdminAuth";
import { adminHref } from "../utils/msimamiziMode";
import { API_URL, smartFetch, getAuthHeaders } from "@/lib/api";

const DEFAULT_IDLE_TIMEOUT_MS = 5 * 60 * 60 * 1000; // 5 hours

export default function AdminLayout({ children }) {
  const { user, adminRole: initialAdminRole, permissions: initialPermissions, isLoading, isAuthenticated, isSuperAdmin, logout } = useAdminAuth();
  const [liveAdminRole, setLiveAdminRole] = useState(initialAdminRole);
  const [livePermissions, setLivePermissions] = useState(initialPermissions);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [location] = useLocation();
  const mainRef = useRef(null);

  useEffect(() => {
    setLiveAdminRole(initialAdminRole);
    setLivePermissions(initialPermissions);
  }, [initialAdminRole, initialPermissions]);

  useEffect(() => {
    if (!isAuthenticated || !isSuperAdmin) return;
    let active = true;
    smartFetch(`${API_URL}/admin/me/permissions`, {
      method: "GET",
      headers: getAuthHeaders(),
      credentials: "include"
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.adminRole) setLiveAdminRole(data.adminRole);
        if (data.permissions) setLivePermissions(data.permissions);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, isSuperAdmin, location]);

  const hasPermission = (permKey) => {
    if (!permKey) return true;
    if (!isSuperAdmin) return false;
    if (!livePermissions) return true;
    if (liveAdminRole?.slug === "super-admin") return true;
    return livePermissions[permKey] === true;
  };

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location]);

  // Enforce 5-hour inactivity auto-logout & single-device session verification
  useEffect(() => {
    if (!isAuthenticated || !isSuperAdmin || typeof window === "undefined") return;

    const idleLimitMs = Math.max(60 * 1000, Number(user?.sessionTimeoutMs || DEFAULT_IDLE_TIMEOUT_MS));
    let idleTimer = null;
    let lastPingAt = Date.now();
    let loggedOut = false;

    const triggerIdleLogout = async () => {
      if (loggedOut) return;
      loggedOut = true;
      sessionStorage.setItem(
        "msimamizi_auth_notice",
        "Your Msimamizi session was automatically logged out after 5 hours of inactivity."
      );
      await logout();
    };

    const resetIdleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(triggerIdleLogout, idleLimitMs);

      const now = Date.now();
      if (now - lastPingAt >= 5 * 60 * 1000) {
        lastPingAt = now;
        smartFetch(`${API_URL}/admin/auth/ping`, {
          method: "POST",
          headers: getAuthHeaders(),
          credentials: "include"
        }).catch(() => {});
      }
    };

    const checkSessionValidity = async () => {
      if (loggedOut || document.hidden) return;
      try {
        const res = await smartFetch(`${API_URL}/admin/auth/session-check`, {
          method: "GET",
          headers: getAuthHeaders(),
          credentials: "include"
        });
        if (res.status === 401) {
          loggedOut = true;
        }
      } catch {
        // Ignore transient network hiccups
      }
    };

    const activityEvents = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"];
    activityEvents.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));
    window.addEventListener("focus", checkSessionValidity);

    resetIdleTimer();
    const sessionCheckInterval = setInterval(checkSessionValidity, 45 * 1000);

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      clearInterval(sessionCheckInterval);
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
      window.removeEventListener("focus", checkSessionValidity);
    };
  }, [isAuthenticated, isSuperAdmin, user?.sessionTimeoutMs, logout]);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#f6f8fb] dark:bg-[#080d16] text-slate-600 dark:text-slate-300 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#0d2240]/5 dark:bg-[#00a99d]/10 border border-[#00a99d]/20 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#00a99d]" />
        </div>
        <p className="text-xs font-semibold tracking-wide uppercase text-slate-500">
          Initializing Msimamizi Control Centre...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to={adminHref("/login")} />;
  }

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#f6f8fb] dark:bg-[#080d16] p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Access Denied</h1>
          <p className="text-xs text-slate-500">
            Msimamizi is restricted exclusively to authorized MakaziFlow Super Administrators.
          </p>
          <Button
            onClick={logout}
            className="bg-[#0d2240] hover:bg-[#132d4a] text-white text-xs cursor-pointer rounded-xl"
          >
            Sign Out &amp; Switch Account
          </Button>
        </div>
      </div>
    );
  }

  const handleToggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsDesktopCollapsed((prev) => !prev);
    }
  };

  const requiredPerm = getRequiredPermissionForAdminPath(location);
  const isRouteAllowed = !requiredPerm || hasPermission(requiredPerm);

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#F4F7FB] dark:bg-[#080d16] flex font-sans antialiased">
      {/* Mobile Sidebar */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetContent side="left" className="p-0 w-64 border-r border-slate-200 bg-white">
          <AdminSidebar user={user} adminRole={liveAdminRole} hasPermission={hasPermission} onClose={() => setIsMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Desktop Rail Sidebar */}
      <aside
        className={cn(
          "hidden md:block shrink-0 h-screen select-none transition-all duration-300 ease-out bg-white",
          isDesktopCollapsed ? "w-17" : "w-64"
        )}
      >
        <div className="w-full h-full overflow-hidden">
          <AdminSidebar user={user} adminRole={liveAdminRole} hasPermission={hasPermission} isCollapsed={isDesktopCollapsed} />
        </div>
      </aside>

      {/* Main Workspace Canvas */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden relative">
        <AdminNavbar
          user={user}
          adminRole={liveAdminRole}
          isDesktopCollapsed={isDesktopCollapsed}
          onToggleSidebar={handleToggleSidebar}
          onLogout={logout}
        />

        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto px-4 py-5 md:px-7 md:py-6 lg:px-8 bg-[#F4F7FB] dark:bg-[#080d16] flex flex-col justify-between"
        >
          <div className="flex-1 max-w-360 w-full mx-auto">
            {isRouteAllowed ? (
              children
            ) : (
              <div className="max-w-lg mx-auto mt-12 bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
                <p className="text-xs text-slate-500">
                  Your assigned role (<strong>{liveAdminRole?.name || "Staff"}</strong>) does not have permission to open this module. Contact your Super Admin to request access.
                </p>
              </div>
            )}
          </div>
          <footer className="mt-10 pt-4 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400 max-w-360 w-full mx-auto">
            <span>© {new Date().getFullYear()} MakaziFlow. All rights reserved.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
