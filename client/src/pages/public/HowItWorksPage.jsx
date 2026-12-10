import {
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  CircleUserRound,
  ClipboardCheck,
  Wallet
} from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import PublicLayout from "@/layouts/PublicLayout";

const steps = [
  {
    icon: CircleUserRound,
    title: "Create your account",
    description: "Register and set up your property management workspace."
  },
  {
    icon: Building2,
    title: "Add your properties",
    description: "Register buildings, units and the property details you need to manage."
  },
  {
    icon: ClipboardCheck,
    title: "Add your tenants",
    description: "Create tenant profiles and assign each tenancy to the right unit."
  },
  {
    icon: Wallet,
    title: "Manage rent",
    description: "Track invoices, payments, balances and rental income in one place."
  },
  {
    icon: BellRing,
    title: "Keep communication moving",
    description: "Use available reminders and tenant communication tools to follow up on key activity."
  },
  {
    icon: BarChart3,
    title: "Monitor performance",
    description: "Review reports, transaction history and portfolio insights as your operation grows."
  }
];

export default function HowItWorksPage() {
  return (
    <PublicLayout>
      <SEO
        title="How MakaziFlow Works"
        canonicalPath="/how-it-works"
        description="Learn how to set up a MakaziFlow workspace, add properties and tenants, manage rent activity and monitor your portfolio."
      />
      <main className="mf-main">
        <section className="mf-page-hero mf-page-hero--steps">
          <div className="mf-container mf-page-hero-content">
            <span className="mf-eyebrow"><span className="mf-eyebrow-dot" /> A clear start-to-finish workflow</span>
            <h1>Get your property operations in order, step by step.</h1>
            <p>Start with the records you already manage and build a useful, connected workspace as you go.</p>
          </div>
        </section>

        <section className="mf-section">
          <div className="mf-container mf-timeline-layout">
            <div className="mf-timeline-intro">
              <span className="mf-kicker">How it works</span>
              <h2>One practical workflow. Six straightforward steps.</h2>
              <p>MakaziFlow gives your team a consistent place to organize the day-to-day work behind rental property management.</p>
              <Link className="mf-text-link" to="/features">Explore platform features <ArrowRight size={16} /></Link>
            </div>
            <ol className="mf-timeline">
              {steps.map(({ icon: Icon, title, description }, index) => (
                <li className="mf-timeline-item" key={title}>
                  <span className="mf-timeline-marker"><Icon size={19} aria-hidden="true" /></span>
                  <div className="mf-timeline-content">
                    <span className="mf-timeline-count">STEP {String(index + 1).padStart(2, "0")}</span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mf-cta-band mf-cta-band--short">
          <div className="mf-container mf-cta-content">
            <div>
              <span className="mf-kicker mf-kicker--light">Ready when you are</span>
              <h2>Start with your first property.</h2>
            </div>
            <Link to="/register?mode=signup" className="mf-btn mf-btn--light">
              Get Started <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
