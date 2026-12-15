const mongoose = require('mongoose');

const DEFAULT_ROLE_PERMISSIONS = {
  can_view_dashboard: true,
  can_manage_users: false,
  can_view_transactions: false,
  can_manage_subscriptions: false,
  can_manage_support: true,
  can_manage_content: false,
  can_manage_settings: false,
  can_manage_team: false,
  can_impersonate: false
};

const adminRoleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, default: '', trim: true },
    isSystem: { type: Boolean, default: false },
    permissions: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ ...DEFAULT_ROLE_PERMISSIONS })
    }
  },
  { timestamps: true }
);

const BUILTIN_ROLES = [
  {
    name: 'Super Admin',
    slug: 'super-admin',
    description: 'Full unrestricted control across Msimamizi, billing, team roles, and platform settings.',
    isSystem: true,
    permissions: {
      can_view_dashboard: true,
      can_manage_users: true,
      can_view_transactions: true,
      can_manage_subscriptions: true,
      can_manage_support: true,
      can_manage_content: true,
      can_manage_settings: true,
      can_manage_team: true,
      can_impersonate: true
    }
  },
  {
    name: 'Support Agent',
    slug: 'support-agent',
    description: 'Handles support tickets, landlord onboarding, and audited portal impersonation without financial controls.',
    isSystem: true,
    permissions: {
      can_view_dashboard: true,
      can_manage_users: true,
      can_view_transactions: false,
      can_manage_subscriptions: false,
      can_manage_support: true,
      can_manage_content: false,
      can_manage_settings: false,
      can_manage_team: false,
      can_impersonate: true
    }
  },
  {
    name: 'Finance Officer',
    slug: 'finance-officer',
    description: 'Manages M-Pesa reconciliation, subscriptions, invoices, and financial exports.',
    isSystem: true,
    permissions: {
      can_view_dashboard: true,
      can_manage_users: false,
      can_view_transactions: true,
      can_manage_subscriptions: true,
      can_manage_support: false,
      can_manage_content: false,
      can_manage_settings: false,
      can_manage_team: false,
      can_impersonate: false
    }
  },
  {
    name: 'Content Editor',
    slug: 'content-editor',
    description: 'Publishes blogs, articles, and portfolio projects.',
    isSystem: true,
    permissions: {
      can_view_dashboard: true,
      can_manage_users: false,
      can_view_transactions: false,
      can_manage_subscriptions: false,
      can_manage_support: false,
      can_manage_content: true,
      can_manage_settings: false,
      can_manage_team: false,
      can_impersonate: false
    }
  }
];

adminRoleSchema.statics.ensureDefaultRoles = async function ensureDefaultRoles() {
  for (const role of BUILTIN_ROLES) {
    await this.findOneAndUpdate(
      { slug: role.slug },
      { $setOnInsert: role },
      { upsert: true, new: true }
    );
  }
};

module.exports = mongoose.model('AdminRole', adminRoleSchema);
module.exports.DEFAULT_ROLE_PERMISSIONS = DEFAULT_ROLE_PERMISSIONS;
module.exports.BUILTIN_ROLES = BUILTIN_ROLES;
