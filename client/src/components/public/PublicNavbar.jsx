import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import MaintenanceBanner from "@/components/MaintenanceBanner";

const navigation = [
  { label: "Home", to: "/" },
  { label: "Features", to: "/features" },
  { label: "How It Works", to: "/how-it-works" },
  { label: "Pricing", to: "/pricing" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" }
];

export default function PublicNavbar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const goTo = (path) => {
    setIsMobileMenuOpen(false);
    navigate(path);
  };

  const handleGetStarted = () => {
    goTo(user ? "/dashboard" : "/register?mode=signup");
  };

  return (
    <header className="mf-header">
      <MaintenanceBanner variant="public" />
      <div className="mf-nav">
        <Link to="/" className="mf-brand" aria-label="MakaziFlow home">
          <img src="/logo.png" alt="MakaziFlow" />
        </Link>

        <nav className="mf-nav-links" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) => `mf-nav-link${isActive ? " is-active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mf-nav-actions">
          <button className="mf-nav-login" type="button" onClick={() => goTo(user ? "/dashboard" : "/login")}>
            {user ? "Dashboard" : "Login"}
          </button>
          <button className="mf-btn mf-btn--primary mf-nav-cta" type="button" onClick={handleGetStarted}>
            {user ? "Open workspace" : "Get Started"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        <button
          className="mf-menu-toggle"
          type="button"
          aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mf-mobile-menu"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
        >
          {isMobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {isMobileMenuOpen && (
        <div id="mf-mobile-menu" className="mf-mobile-menu">
          <nav aria-label="Mobile navigation">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) => `mf-mobile-link${isActive ? " is-active" : ""}`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mf-mobile-actions">
            <button type="button" className="mf-btn mf-btn--quiet" onClick={() => goTo(user ? "/dashboard" : "/login")}>
              {user ? "Dashboard" : "Login"}
            </button>
            <button type="button" className="mf-btn mf-btn--primary" onClick={handleGetStarted}>
              {user ? "Open workspace" : "Get Started"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
