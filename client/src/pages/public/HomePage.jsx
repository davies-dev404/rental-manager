import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  CircleCheck,
  ClipboardList,
  FileText,
  Layers3,
  Users,
  Wallet
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import SEO from "@/components/SEO";
import { HeroDashboardPreview } from "@/components/public/DashboardPreview";
import Reveal from "@/components/public/Reveal";
import PublicLayout from "@/layouts/PublicLayout";
import { useAuth } from "@/lib/auth";

const benefits = [
  {
    icon: Layers3,
    title: "Everything in one place",
    description: "Bring property, unit, tenant and payment records into one connected workspace."
  },
  {
    icon: CircleCheck,
    title: "A clearer rent picture",
    description: "See rent activity, outstanding balances and income without piecing together spreadsheets."
  },
  {
    icon: BellRing,
    title: "Less repetitive follow-up",
    description: "Keep reminders, maintenance activity and tenant records moving through organized workflows."
  }
];

const capabilities = [
  { icon: Building2, title: "Property operations", detail: "Properties, units and portfolio groups" },
  { icon: Users, title: "Tenant records", detail: "Profiles, assignments and tenancy details" },
  { icon: Wallet, title: "Rent tracking", detail: "Invoices, balances and payment history" },
  { icon: BarChart3, title: "Financial visibility", detail: "Reports, expenses and portfolio insights" }
];

const steps = [
  { number: "01", title: "Set up your workspace", text: "Create an account and add the properties you manage." },
  { number: "02", title: "Bring in your records", text: "Add units and tenants, then connect each tenancy to the right unit." },
  { number: "03", title: "Manage with clarity", text: "Track rent, respond to operational needs and review your portfolio." }
];

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const getStartedPath = user ? "/dashboard" : "/register?mode=signup";

  return (
    <PublicLayout>
      <SEO
        title="MakaziFlow | Smarter Property Management Starts Here"
        canonicalPath="/"
        description="Manage properties, tenants, rent collection and maintenance from one powerful platform. MakaziFlow simplifies property management so you can focus on growing your portfolio."
      />
      <main className="mf-main">
        <section className="mf-hero">
          <div className="mf-hero-glow mf-hero-glow--one" />
          <div className="mf-hero-glow mf-hero-glow--two" />
          <div className="mf-container mf-hero-grid">
            <div className="mf-hero-copy mf-enter">
              <span className="mf-eyebrow"><span className="mf-eyebrow-dot" /> Property management, thoughtfully connected</span>
              <h1>Smarter Property Management <span>Starts Here.</span></h1>
              <p>
                Manage properties, tenants, rent collection and maintenance from one powerful platform. MakaziFlow simplifies property management so you can focus on growing your portfolio.
              </p>
              <div className="mf-hero-actions">
                <Link className="mf-btn mf-btn--primary mf-btn--large" to={getStartedPath}>
                  Get Started <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link className="mf-btn mf-btn--outline mf-btn--large" to="/features">
                  Explore Features <ArrowDownRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <div className="mf-hero-note">
                <span><CircleCheck size={15} aria-hidden="true" /> Property and tenant records</span>
                <span><CircleCheck size={15} aria-hidden="true" /> Rent and payment tracking</span>
              </div>
            </div>
            <div className="mf-hero-preview mf-enter mf-enter--delayed">
              <div className="mf-preview-halo" />
              <HeroDashboardPreview />
              <div className="mf-floating-note">
                <span className="mf-floating-icon"><ClipboardList size={17} /></span>
                <span><strong>One clear workspace</strong><small>For your rental operations</small></span>
              </div>
            </div>
          </div>
        </section>

        <section className="mf-section mf-section--compact">
          <div className="mf-container">
            <div className="mf-intro-grid">
              <div>
                <span className="mf-kicker">A calmer way to manage</span>
                <h2>Built for the details behind every property.</h2>
              </div>
              <p className="mf-section-lead">
                MakaziFlow brings your everyday property workflows together, giving landlords and property managers a consistent place to organize operations and understand what needs attention.
              </p>
            </div>
            <div className="mf-benefit-grid">
              {benefits.map(({ icon: Icon, title, description }, index) => (
                <Reveal as="article" className="mf-benefit-card" key={title}>
                  <span className={`mf-icon-tile mf-icon-tile--${index + 1}`}><Icon size={20} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mf-section mf-section--tint">
          <div className="mf-container">
            <div className="mf-section-heading">
              <span className="mf-kicker">One connected platform</span>
              <h2>Practical tools for the work you do every day.</h2>
              <p>From the first tenant record to a month-end statement, keep your operations moving in one place.</p>
            </div>
            <div className="mf-capability-grid">
              {capabilities.map(({ icon: Icon, title, detail }) => (
                <Reveal as="article" className="mf-capability-card" key={title}>
                  <span className="mf-icon-tile"><Icon size={20} aria-hidden="true" /></span>
                  <div><h3>{title}</h3><p>{detail}</p></div>
                  <ArrowRight size={17} className="mf-capability-arrow" aria-hidden="true" />
                </Reveal>
              ))}
            </div>
            <div className="mf-section-link">
              <Link to="/features" className="mf-text-link">Explore all platform features <ArrowRight size={16} /></Link>
            </div>
          </div>
        </section>

        <section className="mf-section">
          <div className="mf-container mf-work-preview">
            <div className="mf-work-copy">
              <span className="mf-kicker">A simpler flow</span>
              <h2>From setup to oversight, without losing the thread.</h2>
              <p>Set up properties and tenants, keep rent activity current, and review the information that helps you plan what comes next.</p>
              <Link to="/how-it-works" className="mf-btn mf-btn--outline">
                See how it works <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="mf-step-stack">
              {steps.map((step) => (
                <Reveal as="article" className="mf-step-card" key={step.number}>
                  <span>{step.number}</span>
                  <div><h3>{step.title}</h3><p>{step.text}</p></div>
                  <FileText size={18} aria-hidden="true" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mf-section mf-testimonials">
          <div className="mf-container">
            <div className="mf-section-heading">
              <span className="mf-kicker">Customer stories</span>
              <h2>Real experiences, shared with permission.</h2>
            </div>
            <div className="mf-testimonial-placeholder">
              <span className="mf-icon-tile"><Users size={20} aria-hidden="true" /></span>
              <div>
                <strong>Verified testimonials coming soon</strong>
                <p>We’ll share customer stories here after they have been reviewed and approved.</p>
              </div>
              <span className="mf-placeholder-label">Placeholder</span>
            </div>
          </div>
        </section>

        <section className="mf-cta-band">
          <div className="mf-cta-orb" />
          <div className="mf-container mf-cta-content">
            <div>
              <span className="mf-kicker mf-kicker--light">Make room to grow</span>
              <h2>Bring your property operations into focus.</h2>
              <p>Start building a more organized view of your properties, tenants and rental activity.</p>
            </div>
            <Link to={getStartedPath} className="mf-btn mf-btn--light mf-btn--large">
              Get Started <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
