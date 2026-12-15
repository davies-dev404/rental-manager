const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  firstName: { type: String, trim: true, default: '' },
  middleName: { type: String, trim: true, default: '' },
  lastName: { type: String, trim: true, default: '' },
  gender: { type: String, enum: ['', 'female', 'male', 'other', 'prefer_not_to_say'], default: '' },
  dateOfBirth: { type: Date },
  landlordCode: { type: String, trim: true, unique: true, sparse: true },
  identificationType: { type: String, enum: ['national_id', 'passport'], default: 'national_id' },
  identificationNumber: {
    type: String,
    trim: true,
    set: (value) => value == null || !String(value).trim() ? undefined : String(value).trim().toUpperCase()
  },
  alternativePhone: { type: String, trim: true, default: '' },
  county: { type: String, trim: true, default: '' },
  subCounty: { type: String, trim: true, default: '' },
  businessRegistrationNumber: { type: String, trim: true, default: '' },
  documents: [{
    title: { type: String, required: true, trim: true },
    category: { type: String, default: 'other', trim: true },
    url: { type: String, required: true, trim: true },
    notes: { type: String, default: '', trim: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  companyName: { type: String, default: '' },
  address: { type: String, default: '' },
  email: { type: String, required: true, unique: true },
  phone: { type: String },
  password: { 
    type: String, 
    required: function() {
      return !this.authProvider || this.authProvider === 'local';
    } 
  },
  authProvider: { type: String, enum: ['local', 'google', 'apple'], default: 'local' },
  googleId: { type: String },
  appleId: { type: String },
  role: { type: String, enum: ['superadmin', 'SUPER_ADMIN', 'admin', 'caretaker', 'landlord', 'tenant', 'manager'], default: 'admin' },
  isSuperAdmin: { type: Boolean, default: false },
  adminRoleId: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminRole', default: null },
  avatar: { type: String, default: 'https://github.com/shadcn.png' },
  isVerified: { type: Boolean, default: false },
  otp: { type: String },
  otpExpires: { type: Date },
  createdAt: { type: Date, default: Date.now },
  twoFactorSecret: { type: String },
  twoFactorEnabled: { type: Boolean, default: false },
  resetPasswordToken: { type: String },
  resetPasswordExpires: { type: Date },
  pendingAdminEmail: { type: String, trim: true, lowercase: true, select: false },
  pendingAdminEmailOtp: { type: String, select: false },
  pendingAdminEmailOtpExpires: { type: Date, select: false },
  hasCompletedOnboarding: { type: Boolean, default: false },
  onboardingRole: { type: String, enum: ['landlord', 'manager', 'caretaker', 'tenant'], default: 'landlord' },
  unitsCount: { type: Number, default: 0 },
  subscriptionTier: { type: String, default: 'starter' },
  activeSubscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'LandlordSubscription' },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
  kraPin: { type: String, default: '' },
  isDemoMode: { type: Boolean, default: false },
  refreshToken: { type: String },
  refreshTokens: [{
    tokenHash: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
    userAgent: { type: String }
  }],
  tokenVersion: { type: Number, default: 0 },
  passwordChangedAt: { type: Date },
  organizationOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },
  accountStatus: {
    type: String,
    enum: ['active', 'suspended', 'pending_verification', 'deactivated'],
    default: 'active',
    index: true
  },
  suspendedAt: { type: Date },
  suspendedReason: { type: String, default: '' },
  suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lastLoginAt: { type: Date },
  lastActiveAt: { type: Date },
  workspaceActiveSessionId: { type: String, default: '' },
  adminActiveSessionId: { type: String, default: '' },
  adminLastActiveAt: { type: Date },
  loginCount: { type: Number, default: 0 },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

userSchema.index({ role: 1, accountStatus: 1, createdAt: -1 });
userSchema.index(
  { identificationNumber: 1 },
  { unique: true, partialFilterExpression: { identificationNumber: { $type: 'string' } } }
);

// Hash password before saving (bcrypt cost 12)
userSchema.pre('save', async function() {
  if (!this.password || !this.isModified('password')) return;
  try {
      this.password = await bcrypt.hash(this.password, 12);
      if (!this.isNew) {
        this.passwordChangedAt = new Date();
      }
  } catch (err) {
      console.error('Bcrypt Hashing Failed:', err);
      throw err;
  }
});

// Method to check password
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
