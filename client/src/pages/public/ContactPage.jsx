import { useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone, Send } from "lucide-react";
import SEO from "@/components/SEO";
import { BUSINESS_CONTACT } from "@/config/business";
import { api } from "@/lib/api";
import PublicLayout from "@/layouts/PublicLayout";

const initialForm = { name: "", email: "", phone: "", subject: "", message: "" };

export default function ContactPage() {
  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await api.submitLandingContact({
        ...form,
        category: "landing_inquiry"
      });
      setFeedback({
        type: "success",
        message: `Thanks for reaching out. Your message has been received${result?.ticketNumber ? ` (reference ${result.ticketNumber})` : ""}.`
      });
      setForm(initialForm);
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.message || "We couldn't send your message. Please try again or email us directly."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <SEO
        title="Contact MakaziFlow"
        canonicalPath="/contact"
        description="Contact the MakaziFlow team with questions about managing your property portfolio."
      />
      <main className="mf-main">
        <section className="mf-page-hero mf-page-hero--contact">
          <div className="mf-container mf-page-hero-content">
            <span className="mf-eyebrow"><span className="mf-eyebrow-dot" /> We’re here to help</span>
            <h1>Let’s talk about your property operations.</h1>
            <p>Send the MakaziFlow team a message and we’ll follow up using the contact details you provide.</p>
          </div>
        </section>

        <section className="mf-section">
          <div className="mf-container mf-contact-layout">
            <aside className="mf-contact-aside">
              <span className="mf-kicker">Get in touch</span>
              <h2>Start a conversation with our team.</h2>
              <p>Have a question about the platform or want to discuss your workflow? Reach out through the form or use the verified contact details below.</p>

              <div className="mf-contact-details">
                <a className="mf-contact-detail" href={BUSINESS_CONTACT.emailHref}>
                  <span className="mf-icon-tile"><Mail size={19} aria-hidden="true" /></span>
                  <span><small>General inquiries</small><strong>{BUSINESS_CONTACT.email}</strong></span>
                </a>
                <a className="mf-contact-detail" href={BUSINESS_CONTACT.supportEmailHref}>
                  <span className="mf-icon-tile"><Mail size={19} aria-hidden="true" /></span>
                  <span><small>Support</small><strong>{BUSINESS_CONTACT.supportEmail}</strong></span>
                </a>
                <a className="mf-contact-detail" href={BUSINESS_CONTACT.phoneHref}>
                  <span className="mf-icon-tile"><Phone size={19} aria-hidden="true" /></span>
                  <span><small>Phone</small><strong>{BUSINESS_CONTACT.phone}</strong></span>
                </a>
                <div className="mf-contact-detail">
                  <span className="mf-icon-tile"><MapPin size={19} aria-hidden="true" /></span>
                  <span><small>Service region</small><strong>Kenya &amp; Africa</strong></span>
                </div>
              </div>
            </aside>

            <div className="mf-contact-card">
              {feedback?.type === "success" ? (
                <div className="mf-form-success" role="status" aria-live="polite">
                  <span className="mf-success-icon"><CheckCircle2 size={26} aria-hidden="true" /></span>
                  <h2>Message received</h2>
                  <p>{feedback.message}</p>
                  <button className="mf-btn mf-btn--outline" type="button" onClick={() => setFeedback(null)}>
                    Send another message
                  </button>
                </div>
              ) : (
                <form className="mf-contact-form" onSubmit={handleSubmit}>
                  <div className="mf-form-heading">
                    <h2>Send us a message</h2>
                    <p>Fields marked with * are required.</p>
                  </div>
                  {feedback?.type === "error" && (
                    <p className="mf-form-error" role="alert">{feedback.message}</p>
                  )}
                  <div className="mf-form-grid">
                    <label className="mf-field">
                      <span>Name *</span>
                      <input name="name" autoComplete="name" value={form.name} onChange={updateField} required maxLength={120} />
                    </label>
                    <label className="mf-field">
                      <span>Email *</span>
                      <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} />
                    </label>
                    <label className="mf-field">
                      <span>Phone *</span>
                      <input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={updateField} required maxLength={32} />
                    </label>
                    <label className="mf-field">
                      <span>Subject *</span>
                      <input name="subject" value={form.subject} onChange={updateField} required maxLength={160} />
                    </label>
                    <label className="mf-field mf-field--full">
                      <span>Message *</span>
                      <textarea name="message" rows="5" value={form.message} onChange={updateField} required maxLength={5000} />
                    </label>
                  </div>
                  <p className="mf-form-note">A phone number is required by the current inquiry service.</p>
                  <button className="mf-btn mf-btn--primary mf-submit" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Sending…" : "Send message"}
                    <Send size={16} aria-hidden="true" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
