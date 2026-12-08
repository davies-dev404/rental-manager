import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, ArrowRight, ShieldCheck, CheckCircle2, Mail } from "lucide-react";
import { api } from "@/lib/api";
import { BUSINESS_CONTACT } from "@/config/business";

export const PRICING_TIERS = [
  {
    id: "starter",
    name: "Starter",
    badge: "Solo Landlords",
    unitsRange: "Up to 5 units",
    minUnits: 1,
    maxUnits: 5,
    monthlyPrice: 1500,
    annualPrice: 1200,
    accentColor: "border-slate-200 hover:border-[#00a99d]/60",
    buttonClass: "bg-[#0d2240] text-white hover:bg-[#1a3a5c]",
    popular: false,
    highlight: "Essential tools for individual landlords managing small residential properties.",
    features: [
      "Up to 5 rental units",
      "M-Pesa, card & bank payment collection",
      "Automated tenant email & SMS notifications",
      "Official PDF payment receipts & invoices",
      "Tenant balance tracking & statements"
    ]
  },
  {
    id: "basic",
    name: "Basic",
    badge: "Small Plots",
    unitsRange: "Up to 10 units",
    minUnits: 1,
    maxUnits: 10,
    monthlyPrice: 2500,
    annualPrice: 2000,
    accentColor: "border-slate-200 hover:border-[#00a99d]/60",
    buttonClass: "bg-[#0d2240] text-white hover:bg-[#1a3a5c]",
    popular: false,
    highlight: "Built for landlords growing into multi-unit residential apartments.",
    features: [
      "Up to 10 rental units",
      "Everything in Starter",
      "Water & electricity sub-meter billing",
      "Automated late payment penalties",
      "Statement reconciliation & arrears tracking"
    ]
  },
  {
    id: "growth",
    name: "Growth",
    badge: "Most Popular",
    unitsRange: "Up to 25 units",
    minUnits: 1,
    maxUnits: 25,
    monthlyPrice: 4500,
    annualPrice: 3600,
    accentColor: "border-[#00a99d] shadow-xl shadow-teal-900/10 ring-2 ring-[#00a99d]/20",
    buttonClass: "bg-[#00a99d] text-white hover:bg-[#008f85] shadow-md shadow-teal-600/20",
    popular: true,
    highlight: "Ideal for growing property managers scaling across multiple residential blocks.",
    features: [
      "Up to 25 rental units",
      "Everything in Basic",
      "Bulk invoicing & automated reminders",
      "Payment reconciliation & arrears ledger",
      "Multi-user team access controls"
    ]
  },
  {
    id: "professional",
    name: "Professional",
    badge: "Property Agencies",
    unitsRange: "Up to 50 units",
    minUnits: 1,
    maxUnits: 50,
    monthlyPrice: 7000,
    annualPrice: 5600,
    accentColor: "border-slate-200 hover:border-[#00a99d]/60",
    buttonClass: "bg-[#0d2240] text-white hover:bg-[#1a3a5c]",
    popular: false,
    highlight: "Advanced real estate operations for busy agencies and estates.",
    features: [
      "Up to 50 rental units",
      "Everything in Growth",
      "KRA eTIMS tax submission tracking",
      "Caretaker & accountant multi-user access",
      "Owner statements & P&L analytics"
    ]
  },
  {
    id: "business",
    name: "Business",
    badge: "Large Portfolios",
    unitsRange: "Up to 100 units",
    minUnits: 1,
    maxUnits: 100,
    monthlyPrice: 12000,
    annualPrice: 9600,
    accentColor: "border-slate-200 hover:border-[#00a99d]/60",
    buttonClass: "bg-[#0d2240] text-white hover:bg-[#1a3a5c]",
    popular: false,
    highlight: "Comprehensive automation for established residential estates up to 100 units.",
    features: [
      "Up to 100 rental units",
      "Everything in Professional",
      "Multi-bank reconciliation support",
      "Full financial & activity audit logs",
      "Role-based staff permissions"
    ]
  },
  {
    id: "enterprise",
    name: "Enterprise",
    badge: "Custom Scale",
    unitsRange: "101+ / Custom Units",
    minUnits: 101,
    maxUnits: 99999,
    monthlyPrice: 20000,
    annualPrice: 16000,
    accentColor: "border-slate-200 hover:border-[#0d2240]/50",
    buttonClass: "bg-slate-900 text-white hover:bg-slate-800",
    popular: false,
    highlight: "Tailored licensing for commercial complexes, real estate businesses, and large portfolios.",
    features: [
      "Custom / Unlimited rental units",
      "Everything in Business",
      "Custom onboarding & team setup",
      "Multi-property portfolio reporting",
      "Dedicated support contact"
    ]
  }
];

function mapServerPlanToTier(plan, fallbackIndex) {
  const code = String(plan?.code || "").toLowerCase();
  const base = PRICING_TIERS.find((t) => t.id === code) || PRICING_TIERS[fallbackIndex] || PRICING_TIERS[0];
  const monthly = Number(plan?.pricing?.monthly || base.monthlyPrice);
  const annualTotal = Number(plan?.pricing?.annual || 0);
  const annualMonthlyEq = annualTotal > 0 ? Math.round(annualTotal / 12) : base.annualPrice;

  return {
    ...base,
    id: code || base.id,
    name: plan?.name || base.name,
    badge: plan?.badge || base.badge,
    unitsRange: plan?.isCustomUnlimited ? "Custom Units" : `Up to ${plan?.maxUnits || base.maxUnits} units`,
    maxUnits: Number(plan?.maxUnits || base.maxUnits),
    monthlyPrice: monthly,
    annualPrice: annualMonthlyEq,
    popular: typeof plan?.isPopular === "boolean" ? plan.isPopular : base.popular,
    highlight: plan?.description || base.highlight,
    features: Array.isArray(plan?.features) && plan.features.length > 0 ? plan.features : base.features
  };
}

export default function PricingPlans({ onSelectPlan }) {
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [selectedUnitsFilter, setSelectedUnitsFilter] = useState("all");
  const [tiers, setTiers] = useState(PRICING_TIERS);

  useEffect(() => {
    let active = true;
    api
      .getSubscriptionPlans()
      .then((plans) => {
        if (!active || !Array.isArray(plans) || plans.length === 0) return;
        setTiers(plans.map((p, idx) => mapServerPlanToTier(p, idx)));
      })
      .catch(() => {
        // Fallback silently to default configurable PRICING_TIERS
      });
    return () => {
      active = false;
    };
  }, []);

  const filterOptions = [
    { label: "All Plans", value: "all" },
    ...tiers.map((tier) => ({
      label: `${tier.name} (${tier.unitsRange})`,
      value: tier.id
    }))
  ];

  const handleSelect = (tier) => {
    if (onSelectPlan) {
      onSelectPlan(tier.id, billingCycle);
    } else {
      window.location.href = `/login?mode=signup&plan=${tier.id}&cycle=${billingCycle}`;
    }
  };

  return (
    <div className="w-full">
      {/* Interactive Controls Bar: Billing Toggle & Unit Range Filter */}
      <div className="flex flex-col items-center justify-center gap-6 mb-12">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setBillingCycle("monthly")}
            className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              billingCycle === "monthly"
                ? "bg-[#0d2240] text-white shadow-sm"
                : "text-slate-600 hover:text-[#0d2240]"
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("annual")}
            className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              billingCycle === "annual"
                ? "bg-[#0d2240] text-white shadow-sm"
                : "text-slate-600 hover:text-[#0d2240]"
            }`}
          >
            <span>Annual Billing</span>
            <span className="rounded-full bg-[#00a99d] text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider">
              Save 20%
            </span>
          </button>
        </div>

        {/* Unit Range Quick Filter */}
        <div className="w-full max-w-4xl">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Filter by portfolio size
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {filterOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelectedUnitsFilter(opt.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  selectedUnitsFilter === opt.value
                    ? "bg-[#0d2240] text-white border-[#0d2240] shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
        {tiers.map((tier, idx) => {
          const isFilterMatch = selectedUnitsFilter === "all" || selectedUnitsFilter === tier.id;
          const displayPrice = billingCycle === "monthly" ? tier.monthlyPrice : tier.annualPrice;

          return (
            <motion.article
              key={tier.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className={`relative flex flex-col justify-between rounded-2xl bg-white border p-6 sm:p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
                tier.accentColor
              } ${isFilterMatch ? "opacity-100" : "opacity-55"} shadow-xs`}
            >
              {tier.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#00a99d] text-white text-[11px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-sm flex items-center gap-1.5 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Most Popular</span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                    {tier.badge}
                  </span>
                  <span className="text-xs font-semibold text-[#008f85] font-mono">
                    {tier.unitsRange}
                  </span>
                </div>

                <h3 className="text-2xl font-bold text-[#0d2240] tracking-tight">
                  {tier.name}
                </h3>

                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">KES</span>
                  <span className="text-4xl font-extrabold tracking-tight text-[#0d2240]">
                    {displayPrice.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500">/mo</span>
                </div>

                {billingCycle === "annual" && tier.monthlyPrice > tier.annualPrice && (
                  <p className="mt-1 text-[11px] text-[#008f85] font-semibold">
                    Billed annually (Save KES {((tier.monthlyPrice - tier.annualPrice) * 12).toLocaleString()}/yr)
                  </p>
                )}

                <p className="mt-3 text-sm leading-relaxed text-slate-600 border-b border-slate-100 pb-4">
                  {tier.highlight}
                </p>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                  {tier.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-2.5">
                      <span className="grid h-4 w-4 place-items-center rounded-full bg-teal-50 text-[#00a99d] shrink-0 mt-1">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                      <span className={fIdx === 0 ? "font-semibold text-[#0d2240]" : ""}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSelect(tier)}
                  className={`w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${tier.buttonClass}`}
                >
                  <span>Choose {tier.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Trial & Custom Portfolio Banner */}
      <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#0d2240] text-[#00a99d] shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-bold text-[#0d2240]">
              14-Day Free Trial &amp; Guided Workspace Setup
            </h4>
            <p className="text-sm text-slate-600 mt-0.5">
              Start with a 14-day free trial to add your properties, units, and tenants. Managing a larger portfolio or custom setup? Reach out to our team.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="#contact-us"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#0d2240] hover:bg-slate-100 transition"
          >
            <Mail className="w-4 h-4 text-[#00a99d]" />
            <span>Contact Us</span>
          </a>
          <a
            href={BUSINESS_CONTACT.phoneHref}
            className="inline-flex items-center px-4 py-2.5 rounded-lg bg-[#0d2240] text-xs sm:text-sm font-semibold text-white hover:bg-[#1a3a5c] transition"
          >
            Call {BUSINESS_CONTACT.phone}
          </a>
        </div>
      </div>
    </div>
  );
}
