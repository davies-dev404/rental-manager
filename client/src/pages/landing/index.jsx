import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import PublicNavbar from "@/components/public/PublicNavbar";
import PublicFooter from "@/components/public/PublicFooter";
import SEO from "@/components/SEO";
import PricingPlans from "@/components/public/PricingPlans";
import CountryPhoneInput from "@/components/public/CountryPhoneInput";
import {
  HeroDashboardPreview,
  ProductShowcaseSection
} from "@/components/public/DashboardPreview";
import { BUSINESS_CONTACT } from "@/config/business";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import {
  Building2,
  Users,
  Wallet,
  Receipt,
  FileBarChart2,
  History,
  BellRing,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  Layers,
  Eye,
  FolderCheck,
  TrendingUp,
  UserCheck,
  Home,
  Briefcase,
  Building,
  ChevronDown,
  Mail,
  PhoneCall,
  MapPin
} from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const [openFaqs, setOpenFaqs] = useState({ 0: true });

  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    phone: "",
    countryCode: "KE",
    role: "landlord",
    units: "1-20",
    message: ""
  });
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [submittedTicketNo, setSubmittedTicketNo] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const targetId = window.location.hash.replace("#", "");
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, []);

  const handleGetStarted = (plan = "", cycle = "") => {
    if (user) {
      setLocation("/dashboard");
      return;
    }
    const params = new URLSearchParams({ mode: "signup" });
    if (plan) params.set("plan", plan);
    if (cycle) params.set("cycle", cycle);
    setLocation(`/login?${params.toString()}`);
  };

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
  };

  const toggleFaq = (idx) => {
    setOpenFaqs((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.phone.trim()) {
      toast({
        variant: "destructive",
        title: "Required Fields Missing",
        description: "Please enter your name, email, and phone number."
      });
      return;
    }

    setIsSubmittingContact(true);
    try {
      const fullPhone = contactForm.phone.trim().startsWith("+")
        ? contactForm.phone.trim()
        : `${contactForm.countryCode === "KE" ? "+254" : ""}${contactForm.phone.trim().replace(/^0+/, "")}` ||
          contactForm.phone.trim();

      const res = await api.submitLandingContact({
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        phone: fullPhone || contactForm.phone.trim(),
        role: contactForm.role,
        units: contactForm.units,
        message: contactForm.message.trim(),
        category: "landing_inquiry"
      });

      setSubmittedTicketNo(res?.ticketNumber || "");
      setContactSubmitted(true);
      toast({
        title: "Inquiry Received",
        description: `Reference ${res?.ticketNumber || ""} logged. Our team will reach out shortly.`
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could Not Submit Inquiry",
        description: err.message || `Please try again or contact us on ${BUSINESS_CONTACT.phone}.`
      });
    } finally {
      setIsSubmittingContact(false);
    }
  };

  const valuePillars = [
    {
      icon: Layers,
      title: "Centralized Property Management",
      description:
        "Manage multiple buildings, individual units, utilities, and property groupings from a single structured workspace."
    },
    {
      icon: Eye,
      title: "Improved Rent Visibility",
      description:
        "See expected rent, collected payments, and outstanding balances clearly across every unit and billing cycle."
    },
    {
      icon: FolderCheck,
      title: "Organized Tenant Records",
      description:
        "Keep tenant profiles, unit assignments, tenancy details, and digital documents neatly stored and easy to search."
    },
    {
      icon: TrendingUp,
      title: "Better Financial Tracking",
      description:
        "Track rent invoices, payments, property expenses, and generate downloadable statements for confident decision-making."
    }
  ];

  const platformFeatures = [
    {
      icon: Building2,
      title: "Property Management",
      description:
        "Organize properties, individual units, utility sub-meters, maintenance requests, and property groupings in one place.",
      status: "Available"
    },
    {
      icon: Users,
      title: "Tenant Management",
      description:
        "Maintain structured tenant profiles, contact records, lease details, and unit occupancy histories without scattered spreadsheets.",
      status: "Available"
    },
    {
      icon: Wallet,
      title: "Rent Collection",
      description:
        "Create rent invoices, accept M-Pesa, card, and bank payments, and monitor outstanding tenant balances in real time.",
      status: "Available"
    },
    {
      icon: Receipt,
      title: "Expense Tracking",
      description:
        "Record and categorize property expenses—including repairs, utilities, salaries, and management fees—against each property.",
      status: "Available"
    },
    {
      icon: FileBarChart2,
      title: "Financial Reports",
      description:
        "Understand income, expenses, arrears, and occupancy trends with exportable PDF and CSV financial statements.",
      status: "Available"
    },
    {
      icon: History,
      title: "Payment Records",
      description:
        "Maintain clear transaction histories, invoice payment allocations, and official downloadable PDF receipts.",
      status: "Available"
    },
    {
      icon: BellRing,
      title: "Automated Reminders",
      description:
        "Support timely rent communication with configurable email, SMS, and WhatsApp reminders and message templates.",
      status: "Available"
    },
    {
      icon: BarChart3,
      title: "Dashboard Analytics",
      description:
        "View key property statistics—unit occupancy, monthly rent performance, arrears lists, and revenue trends—at a glance.",
      status: "Available"
    }
  ];

  const workflowSteps = [
    {
      step: "01",
      title: "Create your account",
      description:
        "Register in minutes as a landlord or property manager and complete a quick guided onboarding for your workspace."
    },
    {
      step: "02",
      title: "Add your properties and tenants",
      description:
        "Set up your properties, units, monthly rent amounts, and tenant profiles to establish a clean digital register."
    },
    {
      step: "03",
      title: "Manage rent, payments and property performance",
      description:
        "Generate invoices, track payments and expenses, send rent reminders, and review financial statements anytime."
    }
  ];

  const audiences = [
    {
      icon: UserCheck,
      title: "Individual Landlords",
      description:
        "Simplify monthly rent tracking, tenant communication, and expense records for your residential rentals without manual notebooks.",
      href: "/landlord",
      cta: "Explore Landlord Tools"
    },
    {
      icon: Home,
      title: "Property Owners",
      description:
        "Maintain full visibility over unit occupancy, expected versus collected rent, maintenance costs, and net property performance.",
      href: "/landlord",
      cta: "View Owner Capabilities"
    },
    {
      icon: Briefcase,
      title: "Property Managers",
      description:
        "Standardize operations across client properties with organized tenant ledgers, caretaker team access, and remittance statements.",
      href: "/property-managers",
      cta: "Explore Agency Tools"
    },
    {
      icon: Building,
      title: "Real Estate Businesses",
      description:
        "Scale multi-building portfolios with centralized invoicing, expense categorization, role-based permissions, and exportable audit trails.",
      href: "/property-managers",
      cta: "Scale Your Portfolio"
    }
  ];

  const faqs = [
    {
      q: "What is MakaziFlow?",
      a: "MakaziFlow is a centralized property management platform built for landlords, property owners, and property managers in Kenya and across Africa. It brings properties, units, tenant records, rent collection, expense tracking, reminders, and financial reports into one workspace."
    },
    {
      q: "Who can use MakaziFlow?",
      a: "MakaziFlow is designed for individual landlords, multi-unit property owners, property managers, and real estate businesses managing residential or commercial rental units."
    },
    {
      q: "Can I manage multiple properties?",
      a: "Yes. You can add multiple properties, organize units under each building, group properties, and view either combined portfolio metrics or property-specific breakdowns."
    },
    {
      q: "Can I track rent payments?",
      a: "Yes. MakaziFlow lets you issue rent invoices, record and reconcile payments (including M-Pesa, card, and bank channels), monitor paid versus outstanding balances, and generate downloadable payment receipts."
    },
    {
      q: "Can I manage tenant information?",
      a: "Yes. You can store tenant profiles, contact details, assigned units, lease documents, and full payment and arrears history in one searchable directory."
    },
    {
      q: "Can I record property expenses and export reports?",
      a: "Yes. You can log and categorize property expenses such as maintenance, utilities, and management fees, and export financial statements and insights in PDF and CSV formats."
    },
    {
      q: "How do I get started?",
      a: "Click Get Started to create your account. Once signed in, the guided onboarding helps you set up your first property, units, and tenants—backed by a 14-day free trial."
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-[#00a99d] selection:text-white">
      <SEO
        title="MakaziFlow | Smart Property Management Platform"
        canonicalPath="/"
        description="Manage properties, tenants, rent payments and expenses with MakaziFlow. Simplify your property management with one centralized platform."
      />

      {/* A. Sticky Navigation Bar */}
      <PublicNavbar />

      <main>
        {/* B. Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-linear-to-b from-[#f4f8fb] via-white to-white pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-teal-100/40 blur-3xl" />
          <div className="pointer-events-none absolute top-1/3 -left-24 h-80 w-80 rounded-full bg-slate-200/40 blur-3xl" />

          <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              {/* Hero Left Copy */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 text-center lg:text-left"
              >
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200/90 bg-teal-50/80 px-3.5 py-1.5 text-xs font-semibold text-[#008f85]">
                  <span className="h-2 w-2 rounded-full bg-[#00a99d]" />
                  <span>Property Management Platform for Kenya &amp; Africa</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-[#0d2240] leading-[1.08]">
                  Your Properties. Your Income.{" "}
                  <span className="text-[#00a99d]">Your Control.</span>
                </h1>

                <p className="mt-5 max-w-xl mx-auto lg:mx-0 text-base sm:text-lg leading-relaxed text-slate-600">
                  Take control of your property business with MakaziFlow. Manage tenants, track rent payments, monitor expenses and access important property insights from one centralized platform.
                </p>

                <p className="mt-3 max-w-xl mx-auto lg:mx-0 text-sm leading-relaxed text-slate-500">
                  Manage properties, tenants, rent payments, expenses and reports from one simple platform. MakaziFlow gives you the tools to manage your property business more efficiently.
                </p>

                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleGetStarted()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d2240] hover:bg-[#1a3a5c] px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-lg shadow-slate-900/10 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4 text-[#00a99d]" />
                  </button>

                  <button
                    type="button"
                    onClick={scrollToFeatures}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 px-7 py-3.5 text-sm sm:text-base font-semibold text-[#0d2240] transition-all cursor-pointer"
                  >
                    <span>Explore Features</span>
                  </button>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00a99d]" />
                    Properties, units &amp; tenant directory
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00a99d]" />
                    M-Pesa, card &amp; bank payment tracking
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00a99d]" />
                    Expenses &amp; financial reports
                  </span>
                </div>
              </motion.div>

              {/* Hero Right Product Preview */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.1 }}
                className="lg:col-span-6 min-w-0"
              >
                <HeroDashboardPreview />
              </motion.div>
            </div>
          </div>
        </section>

        {/* C. Trust and Value Proposition (#about) */}
        <section
          id="about"
          className="py-20 sm:py-24 bg-white border-b border-slate-200/80 scroll-mt-20"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center mb-14">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#0d2240]">
                Why MakaziFlow
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Property Management Built for Clarity and Operational Control
              </h2>
              <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
                Replace disconnected spreadsheets, manual notebooks, and fragmented payment records with one dependable platform tailored for Kenyan and African rental operations.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {valuePillars.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:shadow-md hover:border-[#00a99d]/50 transition-all"
                  >
                    <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d2240] text-[#00a99d]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#0d2240]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* D. Features Section (#features) */}
        <section
          id="features"
          className="py-20 sm:py-24 bg-[#f8fafc] border-b border-slate-200/80 scroll-mt-20"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center mb-14">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#008f85]">
                Platform Capabilities
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Everything You Need to Run Your Properties Efficiently
              </h2>
              <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
                Every core workflow—from unit organization and tenant onboarding to rent collection, expense tracking, and reporting—works together in one platform.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {platformFeatures.map((feature, idx) => {
                const Icon = feature.icon;
                return (
                  <motion.article
                    key={feature.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: idx * 0.04 }}
                    className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:shadow-lg hover:-translate-y-1 hover:border-[#00a99d]/60 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#008f85] group-hover:bg-[#0d2240] group-hover:text-[#00a99d] transition-colors">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {feature.status}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#0d2240]">{feature.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {feature.description}
                      </p>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/features"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0d2240] hover:text-[#008f85] transition-colors"
              >
                <span>View detailed feature breakdown</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* E. Product Showcase (#showcase) */}
        <ProductShowcaseSection />

        {/* F. How It Works (#how-it-works) */}
        <section
          id="how-it-works"
          className="py-20 sm:py-24 bg-white border-b border-slate-200/80 scroll-mt-20"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center mb-14">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#0d2240]">
                How It Works
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Get Up and Running in Three Simple Steps
              </h2>
              <p className="mt-3 text-base sm:text-lg text-slate-600">
                A clear onboarding flow designed to move your portfolio into MakaziFlow without friction.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {workflowSteps.map((item) => (
                <article
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200 bg-slate-50/50 p-7 hover:bg-white hover:shadow-md transition-all"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d2240] text-sm font-bold text-[#00a99d] mb-5">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-bold text-[#0d2240]">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* G. Who MakaziFlow Serves (#who-we-serve) */}
        <section
          id="who-we-serve"
          className="py-20 sm:py-24 bg-[#f8fafc] border-b border-slate-200/80 scroll-mt-20"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center mb-14">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#008f85]">
                Who MakaziFlow Serves
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Designed for Every Stage of Property Ownership &amp; Management
              </h2>
              <p className="mt-3 text-base sm:text-lg text-slate-600">
                Whether you manage a single residential block or oversee multiple client estates across Kenya and Africa.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {audiences.map((aud) => {
                const Icon = aud.icon;
                return (
                  <article
                    key={aud.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-lg hover:border-[#00a99d]/50 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#008f85]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-bold text-[#0d2240]">{aud.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {aud.description}
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-100">
                      <Link
                        href={aud.href}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d2240] hover:text-[#008f85] transition-colors"
                      >
                        <span>{aud.cta}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* H. Pricing Section (#pricing) */}
        <section
          id="pricing"
          className="py-20 sm:py-24 bg-white border-b border-slate-200/80 scroll-mt-20"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center mb-12">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#0d2240]">
                Subscription Plans
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Flexible Plans Built to Grow With Your Units
              </h2>
              <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
                Start with a 14-day free trial and choose a subscription tier matched to your property unit count.
              </p>
            </div>

            <PricingPlans onSelectPlan={(plan, cycle) => handleGetStarted(plan, cycle)} />
          </div>
        </section>

        {/* I. Frequently Asked Questions (#faqs) */}
        <section
          id="faqs"
          className="py-20 sm:py-24 bg-[#f8fafc] border-b border-slate-200/80 scroll-mt-20"
        >
          <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#008f85]">
                FAQs
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d2240]">
                Frequently Asked Questions
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Clear answers about managing your properties, tenants, and payments with MakaziFlow.
              </p>
            </div>

            <div className="space-y-3.5">
              {faqs.map((faq, idx) => {
                const isOpen = !!openFaqs[idx];
                return (
                  <article
                    key={faq.q}
                    className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer hover:bg-slate-50/80 transition-colors"
                      aria-expanded={isOpen}
                    >
                      <span className="text-base font-bold text-[#0d2240]">{faq.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 text-slate-500 transition-transform duration-200 shrink-0 ${
                          isOpen ? "rotate-180 text-[#00a99d]" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-100 px-6 py-4 text-sm sm:text-base leading-relaxed text-slate-600 bg-slate-50/40">
                        {faq.a}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* J. Final CTA Banner */}
        <section className="py-20 sm:py-24 bg-linear-to-br from-[#0d2240] via-[#102b4f] to-[#0a1b33] text-white">
          <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              Simplify Your Property Management Today.
            </h2>
            <p className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-slate-200/90 leading-relaxed">
              Spend less time managing property administration and more time growing your property business.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => handleGetStarted()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#00a99d] hover:bg-[#008f85] px-8 py-4 text-base font-semibold text-white shadow-lg shadow-teal-950/30 transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#contact-us"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 px-7 py-4 text-base font-semibold text-white transition-all"
              >
                Contact Us
              </a>
            </div>
          </div>
        </section>

        {/* Contact / Inquiry Section (#contact-us) */}
        <section id="contact-us" className="py-20 bg-white scroll-mt-20">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Contact Info */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#0d2240]">
                    Contact Us
                  </span>
                  <h2 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-[#0d2240]">
                    Have Questions or Need a Walkthrough?
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                    Reach out to discuss your property portfolio, onboarding questions, or custom subscription needs across Kenya and Africa.
                  </p>
                </div>

                <div className="space-y-3">
                  <a
                    href={BUSINESS_CONTACT.supportEmailHref}
                    className="flex items-center gap-3.5 rounded-xl border border-slate-200 p-4 hover:border-[#00a99d]/60 transition-colors"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-[#008f85] shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Support Email
                      </p>
                      <p className="text-sm font-semibold text-[#0d2240] truncate">
                        {BUSINESS_CONTACT.supportEmail}
                      </p>
                    </div>
                  </a>

                  <a
                    href={BUSINESS_CONTACT.phoneHref}
                    className="flex items-center gap-3.5 rounded-xl border border-slate-200 p-4 hover:border-[#00a99d]/60 transition-colors"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-[#008f85] shrink-0">
                      <PhoneCall className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Phone
                      </p>
                      <p className="text-sm font-semibold text-[#0d2240] truncate">
                        {BUSINESS_CONTACT.phone}
                      </p>
                    </div>
                  </a>

                  <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-[#008f85] shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Service Region
                      </p>
                      <p className="text-sm font-semibold text-[#0d2240]">
                        Kenya &amp; Africa
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Inquiry Form */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-50/40 p-6 sm:p-8 shadow-xs">
                {contactSubmitted ? (
                  <div className="py-10 text-center space-y-4">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-[#00a99d]">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold text-[#0d2240]">
                      Inquiry Received
                    </h3>
                    <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                      Thank you, <strong>{contactForm.name}</strong>. Your inquiry
                      {submittedTicketNo ? ` (${submittedTicketNo})` : ""} has been logged and our team will reach out on{" "}
                      <strong>{contactForm.phone}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleGetStarted()}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0d2240] hover:bg-[#1a3a5c] px-6 py-3 text-sm font-semibold text-white transition cursor-pointer"
                    >
                      <span>Get Started</span>
                      <ArrowRight className="w-4 h-4 text-[#00a99d]" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="grid gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                        >
                          Full Name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          placeholder="Your full name"
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                        >
                          Email Address
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Phone Number
                      </label>
                      <CountryPhoneInput
                        phone={contactForm.phone}
                        countryCode={contactForm.countryCode}
                        onChangePhone={(phone) => setContactForm({ ...contactForm, phone })}
                        onChangeCountry={(countryCode) => setContactForm({ ...contactForm, countryCode })}
                        required
                        placeholder="0712 345678"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-role"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                        >
                          Role
                        </label>
                        <select
                          id="contact-role"
                          value={contactForm.role}
                          onChange={(e) => setContactForm({ ...contactForm, role: e.target.value })}
                          className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20 cursor-pointer"
                        >
                          <option value="landlord">Individual Landlord</option>
                          <option value="property owner">Property Owner</option>
                          <option value="property manager">Property Manager</option>
                          <option value="real estate business">Real Estate Business</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="contact-units"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                        >
                          Estimated Units
                        </label>
                        <select
                          id="contact-units"
                          value={contactForm.units}
                          onChange={(e) => setContactForm({ ...contactForm, units: e.target.value })}
                          className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20 cursor-pointer"
                        >
                          <option value="1-20">1 – 20 Units</option>
                          <option value="21-50">21 – 50 Units</option>
                          <option value="50-200">50 – 200 Units</option>
                          <option value="200+">200+ Units</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                      >
                        Message (Optional)
                      </label>
                      <textarea
                        id="contact-message"
                        rows={3}
                        placeholder="Share your property management goals or questions..."
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingContact}
                      className="mt-1 inline-flex h-12 items-center justify-center rounded-xl bg-[#0d2240] hover:bg-[#1a3a5c] px-6 text-sm font-semibold text-white transition disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmittingContact ? "Sending Inquiry..." : "Send Inquiry"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* K. Footer */}
      <PublicFooter />
    </div>
  );
}
