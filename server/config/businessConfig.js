/**
 * Centralized Business Contact & Platform Defaults
 */
const BUSINESS_CONFIG = {
  name: process.env.BUSINESS_NAME || 'MakaziFlow',
  companyName: 'AfriNexTech',
  companyWebsite: 'https://afrinextech.co.ke',
  website: process.env.PUBLIC_APP_URL || 'https://makaziflow.co.ke',
  phone: process.env.BUSINESS_PHONE || '0790264792',
  email: process.env.BUSINESS_EMAIL || 'info@makaziflow.co.ke',
  supportEmail: process.env.SUPPORT_EMAIL || 'support@makaziflow.co.ke',
  billingEmail: process.env.BILLING_EMAIL || 'billing@makaziflow.co.ke',
  noReplyEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
  address: process.env.BUSINESS_ADDRESS || 'Busia, Kenya',
  defaultCurrency: 'KES',
  defaultTimezone: 'Africa/Nairobi',
  defaultVatRate: Number(process.env.ETIMS_DEFAULT_VAT_RATE || 16)
};

module.exports = BUSINESS_CONFIG;
