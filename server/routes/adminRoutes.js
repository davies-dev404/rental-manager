const express = require('express');
const router = express.Router();

const { requireSuperAdmin, requireAdminPermission, adminActionLimiter } = require('../middleware/adminMiddleware');
const { validateObjectId } = require('../middleware/securityMiddleware');

const dashboardController = require('../controllers/admin/dashboardController');
const userController = require('../controllers/admin/userController');
const user360Controller = require('../controllers/admin/user360Controller');
const propertyController = require('../controllers/admin/propertyController');
const tenantController = require('../controllers/admin/tenantController');
const paymentController = require('../controllers/admin/paymentController');
const reconciliationController = require('../controllers/admin/reconciliationController');
const subscriptionController = require('../controllers/admin/subscriptionController');
const reportController = require('../controllers/admin/reportController');
const supportController = require('../controllers/admin/supportController');
const settingsController = require('../controllers/admin/settingsController');
const activityController = require('../controllers/admin/activityController');
const systemController = require('../controllers/admin/systemController');
const cmsController = require('../controllers/admin/cmsController');
const teamController = require('../controllers/admin/teamController');
const walletBroadcastController = require('../controllers/admin/walletBroadcastController');

router.use(requireSuperAdmin);
router.use(adminActionLimiter);

// Live permissions endpoint for the currently signed-in Msimamizi user
router.get('/me/permissions', (req, res) => {
  return res.json({
    adminRole: req.adminRole || { name: 'Super Admin', slug: 'super-admin' },
    permissions: req.adminPermissions || {}
  });
});

// Overview Dashboard & Demo Data Maintenance Cleanup
router.get('/dashboard', requireAdminPermission('can_view_dashboard'), dashboardController.getOverviewDashboard);
router.post('/system/clear-demo-data', requireAdminPermission('can_manage_settings'), dashboardController.clearDemoData);
router.post('/system/cleanup-test-accounts', requireAdminPermission('can_manage_settings'), dashboardController.cleanupTestAccounts);

// User Management & User 360° Dashboard
router.get('/users/stats', requireAdminPermission('can_manage_users'), userController.getLandlordStats);
router.post('/users', requireAdminPermission('can_manage_users'), userController.createLandlord);
router.get('/users', requireAdminPermission('can_manage_users'), userController.listUsers);
router.get('/users/:id', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.getUser360Overview);
router.patch('/users/:id', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.updateUserProfile);
router.patch('/users/:id/status', requireAdminPermission('can_manage_users'), validateObjectId('id'), userController.updateUserStatus);
router.post('/users/:id/actions', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.performAccountAction);
router.get('/users/:id/export', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.exportUserData);
router.get('/users/:id/properties', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.getUserProperties);
router.patch('/users/:id/properties/:propertyId', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.manageUserProperty);
router.get('/users/:id/tenants', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.getUserTenants);
router.get('/users/:id/payments', requireAdminPermission('can_view_transactions'), validateObjectId('id'), user360Controller.getUserPayments);
router.get('/users/:id/payments/:paymentId', requireAdminPermission('can_view_transactions'), validateObjectId('id'), user360Controller.getUserPaymentInvestigation);
router.get('/users/:id/invoices', requireAdminPermission('can_view_transactions'), validateObjectId('id'), user360Controller.getUserInvoices);
router.post('/users/:id/documents', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.addUserDocument);
router.delete(
  '/users/:id/documents/:documentId',
  requireAdminPermission('can_manage_users'),
  validateObjectId('id'),
  validateObjectId('documentId'),
  user360Controller.deleteUserDocument
);
router.get('/users/:id/subscriptions', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), user360Controller.getUserSubscriptions);
router.post('/users/:id/subscriptions/manage', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), user360Controller.manageUserSubscription);
router.get('/users/:id/security', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.getUserSecurityAudit);
router.get('/users/:id/support', requireAdminPermission('can_manage_support'), validateObjectId('id'), user360Controller.getUserSupportCenter);
router.post('/users/:id/notes', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.createInternalNote);
router.post('/users/:id/notify', requireAdminPermission('can_manage_users'), validateObjectId('id'), user360Controller.sendUserNotification);

// Property Management
router.get('/properties', requireAdminPermission('can_manage_users'), propertyController.listProperties);
router.get('/properties/:id', requireAdminPermission('can_manage_users'), validateObjectId('id'), propertyController.getPropertyDetail);
router.patch('/properties/:id/flag', requireAdminPermission('can_manage_users'), validateObjectId('id'), propertyController.flagProperty);

// Tenant Management
router.get('/tenants', requireAdminPermission('can_manage_users'), tenantController.listTenants);
router.get('/tenants/:id', requireAdminPermission('can_manage_users'), validateObjectId('id'), tenantController.getTenantDetail);

// Payments & Financial Reconciliation / eTIMS Monitoring
router.get('/payments/export', requireAdminPermission('can_view_transactions'), paymentController.exportPaymentsCsv);
router.post('/payments/bulk', requireAdminPermission('can_view_transactions'), paymentController.bulkPaymentAction);
router.get('/payments', requireAdminPermission('can_view_transactions'), paymentController.listPayments);
router.get('/payments/:id', requireAdminPermission('can_view_transactions'), validateObjectId('id'), paymentController.getPaymentDetail);
router.patch('/payments/:id', requireAdminPermission('can_view_transactions'), validateObjectId('id'), paymentController.updatePayment);
router.post('/payments/:id/verify', requireAdminPermission('can_view_transactions'), validateObjectId('id'), paymentController.verifyPayment);
router.post('/payments/:id/requeue', requireAdminPermission('can_view_transactions'), validateObjectId('id'), paymentController.requeuePayment);
router.post('/payments/:id/reverse', requireAdminPermission('can_view_transactions'), validateObjectId('id'), paymentController.reversePayment);
router.get('/reconciliation/overview', requireAdminPermission('can_view_transactions'), reconciliationController.getReconciliationOverview);
router.get('/reconciliation/callbacks', requireAdminPermission('can_view_transactions'), reconciliationController.listCallbacks);
router.post('/reconciliation/callbacks/:id/resolve', requireAdminPermission('can_view_transactions'), validateObjectId('id'), reconciliationController.resolveCallback);
router.get('/reconciliation/etims', requireAdminPermission('can_view_transactions'), reconciliationController.listEtimsSubmissions);
router.post('/reconciliation/etims/:id/retry', requireAdminPermission('can_view_transactions'), validateObjectId('id'), reconciliationController.retryEtimsSubmission);

// Subscription & Plans Management
router.get('/subscriptions', requireAdminPermission('can_manage_subscriptions'), subscriptionController.listSubscriptions);
router.post('/subscriptions/plans', requireAdminPermission('can_manage_subscriptions'), subscriptionController.createPlan);
router.patch('/subscriptions/plans/:id', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), subscriptionController.updatePlan);
router.put('/subscriptions/plans/:id', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), subscriptionController.updatePlan);
router.post('/subscriptions/invoices/:id/settle', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), subscriptionController.settleSubscriptionInvoice);
router.post('/subscriptions/landlords/:id/override', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), subscriptionController.overrideLandlordSubscription);
router.post('/subscriptions/landlords/:id/extend-trial', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), subscriptionController.extendTrial);
router.patch('/subscriptions/:id/lifecycle', requireAdminPermission('can_manage_subscriptions'), validateObjectId('id'), subscriptionController.manageSubscriptionLifecycle);
router.post('/subscriptions/process-expirations', requireAdminPermission('can_manage_subscriptions'), subscriptionController.runExpirySweep);

// Reports & Analytics (JSON, CSV, PDF)
router.get('/reports/:type/export', requireAdminPermission('can_view_transactions'), reportController.exportReport);
router.get('/reports/:type', requireAdminPermission('can_view_transactions'), reportController.getReportData);

// Support Management & Real-Time SSE Stream
router.get('/support/stream', requireAdminPermission('can_manage_support'), supportController.streamAdminSupport);
router.post('/support/log-contact', requireAdminPermission('can_manage_support'), supportController.logContactInteraction);
router.get('/support', requireAdminPermission('can_manage_support'), supportController.listTickets);
router.get('/support/:id', requireAdminPermission('can_manage_support'), validateObjectId('id'), supportController.getTicketDetail);
router.patch('/support/:id', requireAdminPermission('can_manage_support'), validateObjectId('id'), supportController.updateTicket);

// Platform Settings
router.get('/settings', requireAdminPermission('can_manage_settings'), settingsController.getPlatformSettings);
router.patch('/settings', requireAdminPermission('can_manage_settings'), settingsController.updatePlatformSettings);
router.post('/settings/maintenance/notify', requireAdminPermission('can_manage_settings'), settingsController.sendMaintenanceBroadcast);

// AfriNexTech CMS: Blogs & Portfolio Projects Management
router.get('/blogs', requireAdminPermission('can_manage_content'), cmsController.listBlogs);
router.post('/blogs', requireAdminPermission('can_manage_content'), cmsController.createBlog);
router.patch('/blogs/:id', requireAdminPermission('can_manage_content'), validateObjectId('id'), cmsController.updateBlog);
router.delete('/blogs/:id', requireAdminPermission('can_manage_content'), validateObjectId('id'), cmsController.deleteBlog);
router.get('/projects', requireAdminPermission('can_manage_content'), cmsController.listProjects);
router.post('/projects', requireAdminPermission('can_manage_content'), cmsController.createProject);
router.patch('/projects/:id', requireAdminPermission('can_manage_content'), validateObjectId('id'), cmsController.updateProject);
router.delete('/projects/:id', requireAdminPermission('can_manage_content'), validateObjectId('id'), cmsController.deleteProject);

// Security & Audit Logs
router.get('/activity-logs', requireAdminPermission('can_manage_team'), activityController.listAuditLogs);

// Team & Roles + Audited Landlord Portal Impersonation
router.get('/team/roles', requireAdminPermission('can_manage_team'), teamController.listRoles);
router.post('/team/roles', requireAdminPermission('can_manage_team'), teamController.createRole);
router.patch('/team/roles/:id', requireAdminPermission('can_manage_team'), validateObjectId('id'), teamController.updateRole);
router.delete('/team/roles/:id', requireAdminPermission('can_manage_team'), validateObjectId('id'), teamController.deleteRole);
router.get('/team/members', requireAdminPermission('can_manage_team'), teamController.listTeamMembers);
router.post('/team/members', requireAdminPermission('can_manage_team'), teamController.createTeamMember);
router.patch('/team/members/:id', requireAdminPermission('can_manage_team'), validateObjectId('id'), teamController.updateTeamMember);
router.get('/impersonation/logs', requireAdminPermission('can_manage_team'), teamController.listImpersonationLogs);
router.post('/users/:id/impersonate', requireAdminPermission('can_impersonate'), validateObjectId('id'), teamController.startImpersonation);
router.post('/impersonation/:logId/end', requireAdminPermission('can_impersonate'), validateObjectId('logId'), teamController.endImpersonation);

// SMS/WhatsApp Credit Wallets, M-Pesa Daraja Verification & Broadcasts
router.get('/wallets', requireAdminPermission('can_view_transactions'), walletBroadcastController.listWalletsAndGateways);
router.post('/wallets/:landlordId/credit', requireAdminPermission('can_view_transactions'), validateObjectId('landlordId'), walletBroadcastController.creditWallet);
router.post('/payment-configs/:landlordId', requireAdminPermission('can_manage_settings'), validateObjectId('landlordId'), walletBroadcastController.savePaymentConfig);
router.post('/payment-configs/:landlordId/test-daraja', requireAdminPermission('can_manage_settings'), validateObjectId('landlordId'), walletBroadcastController.testDarajaConnection);
router.get('/broadcasts', requireAdminPermission('can_manage_support'), walletBroadcastController.listBroadcastHistory);
router.post('/broadcasts', requireAdminPermission('can_manage_support'), walletBroadcastController.sendBroadcast);

// System Health, Telemetry, Feature Flags & Dead Letter Queue
router.get('/search', requireAdminPermission('can_view_dashboard'), systemController.globalSearch);
router.get('/system-health', requireAdminPermission('can_manage_settings'), systemController.getSystemHealth);
router.get('/metrics', requireAdminPermission('can_manage_settings'), systemController.getPrometheusMetrics);
router.get('/feature-flags', requireAdminPermission('can_manage_settings'), systemController.listFeatureFlags);
router.patch('/feature-flags/:key', requireAdminPermission('can_manage_settings'), systemController.updateFeatureFlag);
router.get('/dlq', systemController.listDeadLetterJobs);
router.post('/dlq/:id/replay', validateObjectId('id'), systemController.replayDeadLetterJob);
router.patch('/dlq/:id/resolve', validateObjectId('id'), systemController.resolveDeadLetterJob);

module.exports = router;
