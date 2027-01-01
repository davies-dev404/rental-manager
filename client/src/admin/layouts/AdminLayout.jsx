import React, { useState, useEffect, useRef } from "react";
import { Redirect, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ShieldAlert, Loader2, Smartphone, CheckCircle2 } from "lucide-react";
import AdminSidebar, { getRequiredPermissionForAdminPath } from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { useAdminAuth } from "../hooks/useAdminAuth";
import { adminHref } from "../utils/msimamiziMode";
import { adminService } from "../services/adminService";
import { useToast } from "@/hooks/use-toast";
import { API_URL, smartFetch, getAuthHeaders } from "@/lib/api";

const DEFAULT_IDLE_TIMEOUT_MS = 5 * 60 * 60 * 1000; // 5 hours

export default function AdminLayout({ children }) {
  const { user, adminRole: initialAdminRole, permissions: initialPermissions, isLoading, isAuthenticated, isSuperAdmin, logout } = useAdminAuth();
  const { toast } = useToast();
  const [liveAdminRole, setLiveAdminRole] = useState(initialAdminRole);
  const [livePermissions, setLivePermissions] = useState(initialPermissions);
  const [phoneInput, setPhoneInput] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneSaved, setPhoneSaved] = useState(() => Boolean(user?.phone));
  const [phoneBannerDismissed, setPhoneBannerDismissed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [location] = useLocation();
  const mainRef = useRef(null);

  useEffect(() => {
    setLiveAdminRole(initialAdminRole);
    setLivePermissions(initialPermissions);
  }, [initialAdminRole, initialPermissions]);

  useEffect(() => {
    if (user?.phone) setPhoneSaved(true);
  }, [user?.phone]);

  const handleSaveAdminPhone = async (e) => {
    e.preventDefault();
    const clean = phoneInput.trim();
    if (!clean) return;
    setSavingPhone(true);
    try {
      const res = await adminService.updateAdminPhone(clean);
      const savedPhone = res?.phone || clean;
      try {
        const stored = localStorage.getItem("rental_user");
        if (stored) {
          const parsed = JSON.parse(stored);
          parsed.phone = savedPhone;
          localStorage.setItem("rental_user", JSON.stringify(parsed));
        }
      } catch {}
      setPhoneSaved(true);
      toast({
        title: "Phone Number Saved",
        description: `SMS OTPs will now be sent to ${savedPhone} on sign-in.`
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could not save phone number",
        description: err.message
      });
    } finally {
      setSavingPhone(false);
    }
  };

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
      <div className="msimamizi-theme min-h-screen w-full flex flex-col items-center justify-center bg-[#F5F7F9] text-[#667085] gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#E7F7F4] border border-[#168F83]/20 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#168F83]" />
        </div>
        <p className="text-xs font-semibold tracking-wide uppercase text-[#667085]">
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
      <div className="msimamizi-theme min-h-screen w-full flex items-center justify-center bg-[#F5F7F9] p-4">
        <div className="max-w-md w-full bg-white border border-[#EAECF0] rounded-2xl shadow-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#101828]">Access Denied</h1>
          <p className="text-xs text-[#667085]">
            Msimamizi is restricted exclusively to authorized MakaziFlow Super Administrators.
          </p>
          <Button
            onClick={logout}
            className="bg-[#168F83] hover:bg-[#12786E] text-white text-xs cursor-pointer rounded-xl"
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
    <div className="msimamizi-theme h-screen w-screen overflow-hidden bg-[#F5F7F9] text-[#344054] flex font-sans antialiased">
      {/* Mobile Sidebar */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetContent side="left" className="p-0 w-64 border-r border-[#EAECF0] bg-white">
          <AdminSidebar user={user} adminRole={liveAdminRole} hasPermission={hasPermission} onClose={() => setIsMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Desktop Rail Sidebar */}
      <aside
        className={cn(
          "hidden md:block shrink-0 h-screen select-none transition-all duration-300 ease-out bg-white",
          isDesktopCollapsed ? "w-18" : "w-64"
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
          hasPermission={hasPermission}
          isDesktopCollapsed={isDesktopCollapsed}
          onToggleSidebar={handleToggleSidebar}
          onLogout={logout}
        />

        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto px-4 py-5 md:px-7 md:py-6 lg:px-8 bg-[#F5F7F9] flex flex-col justify-between"
        >
          <div className="flex-1 max-w-360 w-full mx-auto">
            {!phoneSaved && !phoneBannerDismissed && !user?.phone && (
              <form
                onSubmit={handleSaveAdminPhone}
                className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs"
              >
                <div className="flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950">
                    <p className="font-semibold">Add your phone number for SMS OTP verification</p>
                    <p className="text-amber-800 mt-0.5">
                      Your Msimamizi account has no phone number yet. Add one so future login OTPs arrive on both Email and SMS.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+254712345678"
                    aria-label="Administrator phone number for SMS OTP"
                    className="h-8.5 w-44 rounded-lg border border-amber-300 bg-white px-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#00a99d]"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={savingPhone}
                    className="h-8.5 bg-[#00a99d] hover:bg-[#008f85] text-white text-xs cursor-pointer"
                  >
                    {savingPhone ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1" />}
                    Save
                  </Button>
                  <button
                    type="button"
                    onClick={() => setPhoneBannerDismissed(true)}
                    className="text-[11px] text-amber-700 hover:text-amber-950 px-1.5 cursor-pointer"
                  >
                    Later
                  </button>
                </div>
              </form>
            )}
            {isRouteAllowed ? (
              children
            ) : (
              <div className="max-w-lg mx-auto mt-12 bg-white border border-[#EAECF0] rounded-2xl p-8 text-center shadow-xs space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-[#101828]">Access Restricted</h2>
                <p className="text-xs text-[#667085]">
                  Your assigned role (<strong>{liveAdminRole?.name || "Staff"}</strong>) does not have permission to open this module. Contact your Super Admin to request access.
                </p>
              </div>
            )}
          </div>
          <footer className="mt-10 pt-4 border-t border-[#EAECF0] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#98A2B3] max-w-360 w-full mx-auto">
            <span>© {new Date().getFullYear()} MakaziFlow. All rights reserved.</span>
            <span>Msimamizi Platform Administration</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
