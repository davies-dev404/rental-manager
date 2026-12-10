import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, CircleHelp } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import SEO from "@/components/SEO";
import { api } from "@/lib/api";
import PublicLayout from "@/layouts/PublicLayout";

function formatPrice(value) {
  return Number(value).toLocaleString("en-KE");
}

function getPlanRange(plan) {
  if (plan.isCustomUnlimited) return "Custom portfolio";
  if (plan.maxUnits) return `Up to ${plan.maxUnits} units`;
  return "Portfolio size varies";
}

function hasConfirmedPrice(plan, cycle) {
  return Number(plan?.pricing?.[cycle]) > 0;
}

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [plans, setPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.getSubscriptionPlans()
      .then((response) => {
        if (!active) return;
        if (!Array.isArray(response)) {
          throw new Error("Subscription plans are temporarily unavailable.");
        }
        setPlans(response.filter((plan) => plan?.isActive !== false));
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(error?.message || "Subscription plans are temporarily unavailable.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const comparisonFeatures = useMemo(
    () => [...new Set(plans.flatMap((plan) => Array.isArray(plan.features) ? plan.features : []))],
    [plans]
  );

  const choosePlan = (plan) => {
    if (!hasConfirmedPrice(plan, billingCycle)) {
      navigate("/contact");
      return;
    }
    navigate(`/register?mode=signup&plan=${encodeURIComponent(plan.code)}&cycle=${billingCycle}`);
  };

  return (
    <PublicLayout>
      <SEO
        title="MakaziFlow Pricing"
        canonicalPath="/pricing"
        description="Review current MakaziFlow subscription plans and compare the features available for your property portfolio."
      />
      <main className="mf-main">
        <section className="mf-page-hero mf-page-hero--pricing">
          <div className="mf-container mf-page-hero-content">
            <span className="mf-eyebrow"><span className="mf-eyebrow-dot" /> Plans for your portfolio</span>
            <h1>Choose a plan that fits the way you manage.</h1>
            <p>Plan names, features and pricing are loaded from the active MakaziFlow subscription catalogue.</p>
            <div className="mf-billing-toggle" role="group" aria-label="Billing period">
              <button type="button" aria-pressed={billingCycle === "monthly"} className={billingCycle === "monthly" ? "is-selected" : ""} onClick={() => setBillingCycle("monthly")}>
                Monthly
              </button>
              <button type="button" aria-pressed={billingCycle === "annual"} className={billingCycle === "annual" ? "is-selected" : ""} onClick={() => setBillingCycle("annual")}>
                Yearly
              </button>
            </div>
          </div>
        </section>

        <section className="mf-section">
          <div className="mf-container">
            {isLoading ? (
              <div className="mf-pricing-state" role="status">Loading current plans…</div>
            ) : plans.length ? (
              <>
                <div className="mf-pricing-grid">
                  {plans.map((plan) => {
                    const hasPrice = hasConfirmedPrice(plan, billingCycle);
                    const currency = plan.currency || "KES";
                    return (
                      <article className={`mf-plan-card${plan.isPopular ? " is-popular" : ""}`} key={plan.code}>
                        {plan.isPopular && <span className="mf-popular-badge">Popular</span>}
                        {plan.badge && <span className="mf-plan-badge">{plan.badge}</span>}
                        <h2>{plan.name}</h2>
                        <p className="mf-plan-description">{plan.description || "A MakaziFlow plan for your property operations."}</p>
                        <p className="mf-plan-range">{getPlanRange(plan)}</p>
                        <div className="mf-plan-price">
                          {hasPrice ? (
                            <>
                              <span className="mf-currency">{currency}</span>
                              <strong>{formatPrice(plan.pricing[billingCycle])}</strong>
                              <span className="mf-price-period">/ {billingCycle === "annual" ? "year" : "month"}</span>
                            </>
                          ) : (
                            <strong className="mf-contact-price">Contact Us for Pricing</strong>
                          )}
                        </div>
                        <ul className="mf-plan-features">
                          {(Array.isArray(plan.features) ? plan.features : []).map((feature) => (
                            <li key={feature}><Check size={16} aria-hidden="true" />{feature}</li>
                          ))}
                        </ul>
                        <button className={`mf-btn ${plan.isPopular ? "mf-btn--primary" : "mf-btn--outline"} mf-plan-action`} type="button" onClick={() => choosePlan(plan)}>
                          {hasPrice ? "Get Started" : "Contact Us"}
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </article>
                    );
                  })}
                </div>

                {comparisonFeatures.length > 0 && (
                  <div className="mf-comparison">
                    <div className="mf-section-heading mf-section-heading--left">
                      <span className="mf-kicker">Compare plans</span>
                      <h2>See what’s included.</h2>
                    </div>
                    <div className="mf-table-wrap">
                      <table className="mf-pricing-table">
                        <thead>
                          <tr>
                            <th scope="col">Feature</th>
                            {plans.map((plan) => <th scope="col" key={plan.code}>{plan.name}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {comparisonFeatures.map((feature) => (
                            <tr key={feature}>
                              <th scope="row">{feature}</th>
                              {plans.map((plan) => (
                                <td key={plan.code}>
                                  {plan.features?.includes(feature) ? <Check size={17} aria-label="Included" /> : <span aria-label="Not listed">—</span>}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="mf-pricing-state mf-pricing-empty">
                <span className="mf-icon-tile"><CircleHelp size={20} aria-hidden="true" /></span>
                <h2>Contact us for pricing</h2>
                <p>{loadError || "Current plan details are not available right now. Our team can help you find the right option."}</p>
                <Link to="/contact" className="mf-btn mf-btn--primary">Contact Us <ArrowRight size={16} /></Link>
              </div>
            )}
          </div>
        </section>

        <section className="mf-section mf-section--tint">
          <div className="mf-container mf-faq-layout">
            <div>
              <span className="mf-kicker">Questions</span>
              <h2>Pricing, explained clearly.</h2>
            </div>
            <div className="mf-faq-list">
              <article><h3>Where do the plan details come from?</h3><p>Names, prices and listed features are loaded from the active subscription plans configured for MakaziFlow.</p></article>
              <article><h3>What if a price isn’t shown?</h3><p>We don’t guess. Choose Contact Us and the team can confirm current pricing for your needs.</p></article>
              <article><h3>Can you help me choose a plan?</h3><p>Share your portfolio details through the contact form and the team can help you review available options.</p></article>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
