import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { BUSINESS_CONTACT } from "@/config/business";
import { Mail, Phone, MapPin, ArrowRight } from "lucide-react";

export default function PublicFooter() {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();

  const isLanding = location === "/" || location === "/home";

  const scrollToSection = (sectionId) => {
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
    }, 120);
  };

  const handleGetStarted = () => {
    if (user) {
      setLocation("/dashboard");
    } else {
      setLocation("/login?mode=signup");
    }
  };

  const handleLogin = () => {
    if (user) {
      setLocation("/dashboard");
    } else {
      setLocation("/login");
    }
  };

  return (
    <footer className="bg-[#09182e] text-slate-300 border-t border-slate-800">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center rounded-xl bg-white px-3.5 py-2 shadow-sm">
              <img
                src="/logo.png"
                alt="MakaziFlow"
                className="h-9 w-auto object-contain"
              />
            </Link>
            <p className="text-sm leading-relaxed text-slate-300/90 max-w-sm">
              A centralized property management platform built for landlords, property owners, and property managers in Kenya and across Africa. Manage properties, tenants, rent payments, expenses, and reports in one place.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={handleGetStarted}
                className="inline-flex items-center gap-2 rounded-lg bg-[#00a99d] hover:bg-[#008f85] px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <span>{user ? "Open Dashboard" : "Get Started"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="lg:col-span-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Navigation
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  onClick={() => {
                    if (isLanding) window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Home
                </Link>
              </li>
              <li>
                <a
                  href="/#features"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection("features");
                  }}
                  className="hover:text-white transition-colors"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="/#how-it-works"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection("how-it-works");
                  }}
                  className="hover:text-white transition-colors"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="/#pricing"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection("pricing");
                  }}
                  className="hover:text-white transition-colors"
                >
                  Pricing
                </a>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/faqs" className="hover:text-white transition-colors">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          {/* Product Links */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Product
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/features" className="hover:text-white transition-colors">
                  Platform Features
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-white transition-colors">
                  Subscription Plans
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  For Individual Landlords
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  For Property Managers
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleGetStarted}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Get Started
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Legal */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Contact
            </h2>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href={BUSINESS_CONTACT.phoneHref}
                  className="inline-flex items-center gap-2.5 hover:text-white transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#00a99d] shrink-0" />
                  <span>{BUSINESS_CONTACT.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={BUSINESS_CONTACT.emailHref}
                  className="inline-flex items-center gap-2.5 break-all hover:text-white transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#00a99d] shrink-0" />
                  <span>{BUSINESS_CONTACT.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={BUSINESS_CONTACT.supportEmailHref}
                  className="inline-flex items-center gap-2.5 break-all hover:text-white transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#00a99d] shrink-0" />
                  <span>{BUSINESS_CONTACT.supportEmail}</span>
                </a>
              </li>
              <li className="inline-flex items-center gap-2.5 text-slate-400">
                <MapPin className="w-4 h-4 text-[#00a99d] shrink-0" />
                <span>Serving Kenya &amp; Africa</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal & Copyright Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="text-center sm:text-left">
            © {new Date().getFullYear()} {BUSINESS_CONTACT.name}. All rights reserved. Built by{" "}
            <a
              href={BUSINESS_CONTACT.companyWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-200 hover:text-[#00a99d] underline underline-offset-2 transition-colors"
            >
              {BUSINESS_CONTACT.companyName}
            </a>
            .
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
