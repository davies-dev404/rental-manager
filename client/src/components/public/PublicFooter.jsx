import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { BUSINESS_CONTACT } from "@/config/business";
import { useAuth } from "@/lib/auth";

const footerLinks = [
  { label: "Home", to: "/" },
  { label: "Features", to: "/features" },
  { label: "How It Works", to: "/how-it-works" },
  { label: "Pricing", to: "/pricing" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" }
];

export default function PublicFooter() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <footer className="mf-footer">
      <div className="mf-container">
        <div className="mf-footer-main">
          <div className="mf-footer-brand">
            <Link to="/" className="mf-footer-logo" aria-label="MakaziFlow home">
              <img src="/logo.png" alt="MakaziFlow" />
            </Link>
            <p>
              A clearer way to manage rental properties, tenants, payments and
              day-to-day operations.
            </p>
            <button
              type="button"
              className="mf-btn mf-btn--primary"
              onClick={() => navigate(user ? "/dashboard" : "/register?mode=signup")}
            >
              {user ? "Open workspace" : "Get Started"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="mf-footer-column">
            <h2>Explore</h2>
            <nav aria-label="Footer navigation">
              {footerLinks.map((item) => (
                <Link key={item.to} to={item.to}>{item.label}</Link>
              ))}
            </nav>
          </div>

          <div className="mf-footer-column">
            <h2>Account</h2>
            <nav aria-label="Account links">
              <Link to="/login">Login</Link>
              <Link to="/register?mode=signup">Create an account</Link>
              <Link to="/privacy">Privacy Policy</Link>
              <Link to="/terms">Terms and Conditions</Link>
            </nav>
          </div>

          <div className="mf-footer-column mf-footer-contact">
            <h2>Contact</h2>
            <a href={BUSINESS_CONTACT.emailHref}>
              <Mail size={16} aria-hidden="true" />
              <span>{BUSINESS_CONTACT.email}</span>
            </a>
            <a href={BUSINESS_CONTACT.supportEmailHref}>
              <Mail size={16} aria-hidden="true" />
              <span>{BUSINESS_CONTACT.supportEmail}</span>
            </a>
            <a href={BUSINESS_CONTACT.phoneHref}>
              <Phone size={16} aria-hidden="true" />
              <span>{BUSINESS_CONTACT.phone}</span>
            </a>
            <p><MapPin size={16} aria-hidden="true" /> Serving Kenya &amp; Africa</p>
          </div>
        </div>

        <div className="mf-footer-bottom">
          <span>
            © {new Date().getFullYear()} {BUSINESS_CONTACT.name}. Powered by{" "}
            <a href={BUSINESS_CONTACT.companyWebsite} target="_blank" rel="noreferrer">
              {BUSINESS_CONTACT.companyName}
            </a>
          </span>
          <span>Property operations, made clearer.</span>
        </div>
      </div>
    </footer>
  );
}
