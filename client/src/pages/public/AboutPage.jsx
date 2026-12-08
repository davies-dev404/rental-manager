import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import PublicNavbar from "@/components/public/PublicNavbar";
import PublicFooter from "@/components/public/PublicFooter";
import SEO from "@/components/SEO";
import {
  Building2,
  Users,
  Wallet,
  Receipt,
  FileBarChart2,
  Target,
  Compass,
  Sparkles,
  Eye,
  ShieldCheck,
  Lightbulb,
  HeartHandshake,
  CheckCircle2,
  ArrowRight
} from "lucide-react";

export default function AboutPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const handleGetStarted = () => {
    if (user) {
      setLocation("/dashboard");
    } else {
      setLocation("/login?mode=signup");
    }
  };

  const values = [
    {
      icon: Sparkles,
      title: "Simplicity",
      description:
        "Clear workflows that replace cluttered spreadsheets and manual notebooks with an intuitive daily workspace."
    },
    {
      icon: Eye,
      title: "Transparency",
      description:
        "Accurate rent ledgers, clear payment histories, and structured financial records so nothing gets lost."
    },
    {
      icon: ShieldCheck,
      title: "Reliability",
      description:
        "Dependable cloud-based record keeping that keeps property, tenant, and payment information accessible when needed."
    },
    {
      icon: Lightbulb,
      title: "Innovation",
      description:
        "Practical digital tools built around modern payment channels, automated reminders, and streamlined reporting."
    },
    {
      icon: HeartHandshake,
      title: "Customer-focused service",
      description:
        "Built around the everyday realities of landlords, property owners, and property managers."
    }
  ];

  const offerings = [
    {
      icon: Building2,
      title: "Property & Unit Management",
      description:
        "Organize buildings, individual units, utility sub-meter tracking, maintenance records, and property groupings in one structured directory."
    },
    {
      icon: Users,
      title: "Tenant Management",
      description:
        "Maintain searchable tenant profiles, unit assignments, tenancy records, and lease documents with full balance visibility."
    },
    {
      icon: Wallet,
      title: "Rent Tracking & Collection",
      description:
        "Generate rent invoices, track paid and outstanding balances, issue receipts, and support digital payment reconciliation including M-Pesa, card, and bank channels."
    },
    {
      icon: Receipt,
      title: "Expense Management",
      description:
        "Record and categorize property operating expenses—such as maintenance, utilities, wages, and management fees—against specific properties."
    },
    {
      icon: FileBarChart2,
      title: "Financial Reporting",
      description:
        "Review portfolio income, expenses, arrears, and occupancy insights, and export clear statements in PDF and CSV formats."
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-[#00a99d] selection:text-white">
      <SEO
        title="About MakaziFlow | Smart Property Management Platform"
        canonicalPath="/about"
        description="MakaziFlow is designed to simplify property management by bringing property records, tenant information, rent collection and financial tracking into one centralized platform."
      />

      <PublicNavbar />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-linear-to-b from-[#f4f8fb] via-white to-white py-16 sm:py-24">
          <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-teal-100/40 blur-3xl" />
          <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#008f85]">
              About Us
            </span>
            <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0d2240]">
              About MakaziFlow
            </h1>
            <p className="mt-5 mx-auto max-w-3xl text-base sm:text-lg leading-relaxed text-slate-600">
              MakaziFlow is designed to simplify property management by bringing property records, tenant information, rent collection and financial tracking into one centralized platform.
            </p>
          </div>
        </section>

        {/* Our Story */}
        <section className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#008f85]">
                  Our Story
                </span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0d2240]">
                  Built to Replace Fragmented Property Administration
                </h2>
              </div>
              <div className="lg:col-span-8 space-y-4 text-base leading-relaxed text-slate-600">
                <p>
                  Managing rental properties often involves juggling paper notebooks, disconnected spreadsheets, manual payment verification, and scattered tenant messages. As portfolios grow across multiple units or buildings, keeping track of who has paid, which balances are overdue, and how expenses affect overall property income becomes increasingly time-consuming.
                </p>
                <p>
                  MakaziFlow was created to solve these everyday operational challenges by giving landlords, property owners, and property managers in Kenya and across Africa a single digital system where properties, tenants, rent invoices, payment records, expenses, and reports stay organized and connected.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="py-16 sm:py-20 bg-[#f8fafc] border-b border-slate-200/80">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#0d2240] text-[#00a99d]">
                  <Target className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#0d2240]">Our Mission</h2>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  To make property management more organized, transparent and efficient through accessible technology.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-[#008f85]">
                  <Compass className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#0d2240]">Our Vision</h2>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  To become a trusted property management solution for landlords and property managers across Africa.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Our Values */}
        <section className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-[#008f85]">
                Our Values
              </span>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Principles That Guide the Platform
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {values.map((val) => {
                const Icon = val.icon;
                return (
                  <article
                    key={val.title}
                    className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:border-[#00a99d]/60 hover:shadow-md transition-all"
                  >
                    <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#008f85]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#0d2240]">{val.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {val.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* What We Offer */}
        <section className="py-16 sm:py-20 bg-[#f8fafc] border-b border-slate-200/80">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-[#008f85]">
                What We Offer
              </span>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Core Capabilities Available in MakaziFlow
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Built-in operational modules designed to keep every part of your rental workflow aligned.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {offerings.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d2240] text-[#00a99d]">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          Available
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#0d2240]">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 sm:py-24 bg-linear-to-br from-[#0d2240] via-[#102b4f] to-[#0a1b33] text-white">
          <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Ready to simplify your property management?
            </h2>
            <p className="mt-4 mx-auto max-w-2xl text-base sm:text-lg text-slate-200/90 leading-relaxed">
              Create your MakaziFlow account to organize your properties, tenants, rent collection, expenses, and reports in one centralized workspace.
            </p>
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={handleGetStarted}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00a99d] hover:bg-[#008f85] px-8 py-4 text-base font-semibold text-white shadow-lg shadow-teal-950/30 transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
