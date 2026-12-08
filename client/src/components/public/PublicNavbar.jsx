import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { ArrowRight, Menu, X } from "lucide-react";
import MaintenanceBanner from "@/components/MaintenanceBanner";

export default function PublicNavbar() {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isLanding = location === "/" || location === "/home";

  const scrollToSection = (sectionId) => {
    setIsMobileMenuOpen(false);
    if (isLanding) {
      if (sectionId === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }

    if (sectionId === "top") {
      setLocation("/");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setLocation(`/#${sectionId}`);
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }, 150);
  };

  const handleGetStarted = (plan = "") => {
    setIsMobileMenuOpen(false);
    if (user) {
      setLocation("/dashboard");
    } else {
      setLocation(`/login?mode=signup${plan ? `&plan=${plan}` : ""}`);
    }
  };

  const handleLogin = () => {
    setIsMobileMenuOpen(false);
    if (user) {
      setLocation("/dashboard");
    } else {
      setLocation("/login");
    }
  };

  const navItems = [
    { label: "Home", type: "route", href: "/", active: isLanding },
    { label: "Features", type: "section", sectionId: "features", href: "/#features", active: location === "/features" },
    { label: "How It Works", type: "section", sectionId: "how-it-works", href: "/#how-it-works", active: false },
    { label: "Pricing", type: "section", sectionId: "pricing", href: "/#pricing", active: location === "/pricing" },
    { label: "About", type: "route", href: "/about", active: location === "/about" }
  ];

  const handleNavClick = (e, item) => {
    if (item.type === "route") {
      setIsMobileMenuOpen(false);
      if (location === item.href) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    e.preventDefault();
    scrollToSection(item.sectionId);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 text-slate-900 backdrop-blur-md">
      <MaintenanceBanner variant="public" />
      <div className="mx-auto flex h-18 w-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={() => {
            setIsMobileMenuOpen(false);
            if (isLanding) window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex items-center cursor-pointer group shrink-0"
          aria-label="MakaziFlow Home"
        >
          <img
            src="/logo.png"
            alt="MakaziFlow"
            className="h-10 sm:h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) =>
            item.type === "route" ? (
              <Link
                key={item.label}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className={`relative py-1 transition-colors hover:text-[#0d2240] cursor-pointer ${
                  item.active ? "text-[#0d2240] font-semibold" : ""
                }`}
              >
                {item.label}
                {item.active && (
                  <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-[#00a99d]" />
                )}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className={`relative py-1 transition-colors hover:text-[#0d2240] cursor-pointer ${
                  item.active ? "text-[#0d2240] font-semibold" : ""
                }`}
              >
                {item.label}
                {item.active && (
                  <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-[#00a99d]" />
                )}
              </a>
            )
          )}
        </nav>

        {/* Desktop Auth & Primary CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden lg:inline-block text-xs text-slate-500">
                Signed in as <strong className="text-slate-800">{user.name || "User"}</strong>
              </span>
              <button
                type="button"
                onClick={() => setLocation("/dashboard")}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0d2240] hover:bg-[#1a3a5c] px-5 py-2.5 text-sm font-semibold text-white transition-all shadow-sm cursor-pointer"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-4 h-4 text-[#00a99d]" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleLogin}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#0d2240] hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleGetStarted()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d2240] hover:bg-[#1a3a5c] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 text-[#00a99d]" />
              </button>
            </>
          )}
        </div>

        {/* Mobile Actions & Menu Trigger */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => handleGetStarted()}
            className="rounded-lg bg-[#0d2240] px-3.5 py-2 text-xs font-semibold text-white shadow-xs cursor-pointer"
          >
            {user ? "Dashboard" : "Get Started"}
          </button>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 hover:text-[#0d2240] transition-colors cursor-pointer"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-5 md:hidden shadow-lg">
          <nav aria-label="Mobile navigation" className="space-y-1">
            {navItems.map((item) =>
              item.type === "route" ? (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    item.active
                      ? "bg-teal-50/70 text-[#0d2240] font-semibold"
                      : "text-slate-700 hover:bg-slate-50 hover:text-[#0d2240]"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0d2240] transition-colors"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-2 gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setLocation("/dashboard");
                }}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0d2240] py-2.5 text-sm font-semibold text-white"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4 text-[#00a99d]" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="rounded-lg border border-slate-300 bg-white py-2.5 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleGetStarted()}
                  className="rounded-lg bg-[#0d2240] py-2.5 text-center text-sm font-semibold text-white hover:bg-[#1a3a5c]"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
