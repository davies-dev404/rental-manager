import {
  ArrowRight,
  Compass,
  Eye,
  HeartHandshake,
  Lightbulb,
  ShieldCheck,
  Target
} from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import PublicLayout from "@/layouts/PublicLayout";
import Reveal from "@/components/public/Reveal";

const principles = [
  {
    icon: Eye,
    title: "Clarity",
    description: "Make property, tenant and payment information easier to find and understand."
  },
  {
    icon: ShieldCheck,
    title: "Reliable records",
    description: "Keep operational details structured, connected and available when decisions need to be made."
  },
  {
    icon: Lightbulb,
    title: "Practical technology",
    description: "Focus on useful tools that help reduce manual effort in everyday property workflows."
  },
  {
    icon: HeartHandshake,
    title: "People first",
    description: "Build around the needs of landlords, property owners, tenants and property managers."
  }
];

export default function AboutPage() {
  return (
    <PublicLayout>
      <SEO
        title="About MakaziFlow"
        canonicalPath="/about"
        description="Learn about MakaziFlow's mission to make property management more organized, transparent and efficient."
      />
      <main className="mf-main">
        <section className="mf-page-hero mf-page-hero--about">
          <div className="mf-container mf-page-hero-content">
            <span className="mf-eyebrow"><span className="mf-eyebrow-dot" /> About MakaziFlow</span>
            <h1>Property management can feel more organized.</h1>
            <p>MakaziFlow brings the records, workflows and insights behind rental operations into one connected platform.</p>
          </div>
        </section>

        <section className="mf-section">
          <div className="mf-container mf-about-story">
            <div>
              <span className="mf-kicker">Why we’re here</span>
              <h2>Less time piecing records together. More confidence in what’s happening.</h2>
            </div>
            <div className="mf-about-copy">
              <p>
                Managing rental properties can mean moving between notebooks, spreadsheets, messages and payment records. As a portfolio grows, it becomes harder to see the details that need attention and keep information consistent.
              </p>
              <p>
                MakaziFlow is designed to give landlords and property managers a central place to organize property and tenant records, follow rent activity, track maintenance and review financial information.
              </p>
            </div>
          </div>
        </section>

        <section className="mf-section mf-section--tint">
          <div className="mf-container">
            <div className="mf-section-heading">
              <span className="mf-kicker">Mission &amp; vision</span>
              <h2>Make better property operations more accessible.</h2>
            </div>
            <div className="mf-mission-grid">
              <article className="mf-mission-card">
                <span className="mf-icon-tile"><Target size={21} aria-hidden="true" /></span>
                <h3>Our mission</h3>
                <p>To make property management more organized, transparent and efficient through accessible technology.</p>
              </article>
              <article className="mf-mission-card mf-mission-card--dark">
                <span className="mf-icon-tile"><Compass size={21} aria-hidden="true" /></span>
                <h3>Our vision</h3>
                <p>To become a trusted property management solution for landlords and property managers across Africa.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="mf-section">
          <div className="mf-container">
            <div className="mf-section-heading">
              <span className="mf-kicker">Our approach</span>
              <h2>Useful tools, grounded in everyday work.</h2>
              <p>We focus on making essential property information easier to manage and act on.</p>
            </div>
            <div className="mf-principle-grid">
              {principles.map(({ icon: Icon, title, description }) => (
                <Reveal as="article" className="mf-principle-card" key={title}>
                  <span className="mf-icon-tile"><Icon size={20} aria-hidden="true" /></span>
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
              <span className="mf-kicker mf-kicker--light">Discover the platform</span>
              <h2>See how MakaziFlow can support your work.</h2>
            </div>
            <Link to="/features" className="mf-btn mf-btn--light">
              Explore Features <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
