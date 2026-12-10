import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import PublicLayout from "@/layouts/PublicLayout";
import Reveal from "@/components/public/Reveal";
import { platformFeatures } from "@/data/features";

export default function FeaturesPage() {
  return (
    <PublicLayout>
      <SEO
        title="Property Management Features"
        canonicalPath="/features"
        description="Explore MakaziFlow tools for property portfolios, tenants, rent tracking, maintenance, reminders and financial reporting."
      />
      <main className="mf-main">
        <section className="mf-page-hero">
          <div className="mf-container mf-page-hero-content">
            <span className="mf-eyebrow"><span className="mf-eyebrow-dot" /> MakaziFlow platform</span>
            <h1>More clarity across every part of property management.</h1>
            <p>Bring your essential records and workflows together—from portfolio setup through rent tracking and reporting.</p>
            <Link className="mf-btn mf-btn--primary mf-btn--large" to="/register?mode=signup">
              Get Started <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="mf-section">
          <div className="mf-container">
            <div className="mf-feature-spotlight">
              <div className="mf-feature-spotlight-copy">
                <span className="mf-kicker">A connected view</span>
                <h2>Keep the important details close at hand.</h2>
                <p>
                  MakaziFlow brings property, tenant and financial information into a central workspace, so you can move between daily tasks and portfolio oversight without losing context.
                </p>
                <ul className="mf-check-list">
                  <li><Check size={16} />Property and unit records</li>
                  <li><Check size={16} />Tenant assignments and account activity</li>
                  <li><Check size={16} />Financial reports and statements</li>
                </ul>
              </div>
              <div className="mf-product-image">
                <img src="/dashboard-screenshot.png" alt="MakaziFlow dashboard interface preview" loading="lazy" />
                <span>Product interface preview</span>
              </div>
            </div>

            <div className="mf-section-heading mf-section-heading--left mf-feature-heading">
              <span className="mf-kicker">Platform capabilities</span>
              <h2>Tools designed around real property workflows.</h2>
            </div>
            <div className="mf-feature-grid">
              {platformFeatures.map(({ icon: Icon, title, description }, index) => (
                <Reveal as="article" className="mf-feature-card" key={title}>
                  <div className="mf-feature-card-top">
                    <span className="mf-icon-tile"><Icon size={20} aria-hidden="true" /></span>
                    <span className="mf-feature-index">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mf-cta-band mf-cta-band--short">
          <div className="mf-container mf-cta-content">
            <div>
              <span className="mf-kicker mf-kicker--light">Your next step</span>
              <h2>See how MakaziFlow fits your workflow.</h2>
            </div>
            <Link to="/contact" className="mf-btn mf-btn--light">
              Talk to our team <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
