import { useEffect } from "react";
import { Switch, Route, Redirect, useLocation } from "wouter";
import {
  BrowserRouter,
  Navigate as BrowserNavigate,
  Route as BrowserRoute,
  Routes,
  useLocation as useBrowserLocation
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider, useAuth } from "@/lib/auth";
import LoginPage from "@/pages/auth/Login";
import PasswordResetPage from "@/pages/auth/PasswordResetPage";
import HomePage from "@/pages/public/HomePage";
import AboutPage from "@/pages/public/AboutPage";
import FeaturesPage from "@/pages/public/FeaturesPage";
import PricingPage from "@/pages/public/PricingPage";
import HowItWorksPage from "@/pages/public/HowItWorksPage";
import ContactPage from "@/pages/public/ContactPage";
import FaqsPage from "@/pages/public/FaqsPage";
import LandlordPage from "@/pages/public/LandlordPage";
import PropertyManagersPage from "@/pages/public/PropertyManagersPage";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ErrorBoundary";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import { Loader2 } from "lucide-react";
import Dashboard from "@/pages/dashboard";
import PropertiesPage from "@/pages/properties";
import { ThemeProvider } from "@/components/theme-provider";
import TenantsPage from "@/pages/tenants";
import PaymentsPageLegacy from "@/pages/payments";
import SettingsPage from "@/pages/settings";
import RemindersPage from "@/pages/reminders";
import ReportsPage from "@/pages/reports";
import ActivityLogsPage from "@/pages/activity-logs";
import DocumentsPage from "@/pages/documents";
import PrivacyPolicy from "@/pages/support/Privacy";
import TermsOfService from "@/pages/support/Terms";
import Support from "@/pages/support/Support";
import PublicSupportReply from "@/pages/support/PublicSupportReply";
import ExpensesPageLegacy from "@/pages/expenses";
import InvoicesPage from "@/pages/financials/InvoicesPage";
import PaymentsPage from "@/pages/financials/PaymentsPage";
import ExpensesPage from "@/pages/financials/ExpensesPage";
import UtilitiesPage from "@/pages/properties/UtilitiesPage";
import PropertyGroupingPage from "@/pages/properties/PropertyGroupingPage";
import MaintenancePage from "@/pages/properties/MaintenancePage";
import UnitsPage from "@/pages/properties/UnitsPage";
import StatementsPage from "@/pages/reports/StatementsPage";
import InsightsPage from "@/pages/reports/InsightsPage";
import BillingDashboardPage from "@/pages/billing";
import SmsTopupPage from "@/pages/communication/SmsTopupPage";
import { isMsimamiziHost, isLocalDevHost } from "@/admin/utils/msimamiziMode";
import AdminLogin from "@/admin/pages/AdminLogin";
import AdminLayout from "@/admin/layouts/AdminLayout";
import AdminDashboard from "@/admin/pages/AdminDashboard";
import AdminUsers from "@/admin/pages/AdminUsers";
import AdminUserNew from "@/admin/pages/AdminUserNew";
import AdminUserDetail from "@/admin/pages/AdminUserDetail";
import AdminUserEdit from "@/admin/pages/AdminUserEdit";
import AdminUserPassword from "@/admin/pages/AdminUserPassword";
import AdminUserNotify from "@/admin/pages/AdminUserNotify";
import AdminProperties from "@/admin/pages/AdminProperties";
import AdminPropertyDetail from "@/admin/pages/AdminPropertyDetail";
import AdminPayments from "@/admin/pages/AdminPayments";
import AdminPaymentDetail from "@/admin/pages/AdminPaymentDetail";
import AdminSubscriptions from "@/admin/pages/AdminSubscriptions";
import AdminSubscriptionPlanForm from "@/admin/pages/AdminSubscriptionPlanForm";
import AdminSubscriptionOverride from "@/admin/pages/AdminSubscriptionOverride";
import AdminReports from "@/admin/pages/AdminReports";
import AdminSupport from "@/admin/pages/AdminSupport";
import AdminSupportLog from "@/admin/pages/AdminSupportLog";
import AdminSupportDetail from "@/admin/pages/AdminSupportDetail";
import AdminBlogs from "@/admin/pages/AdminBlogs";
import AdminProjects from "@/admin/pages/AdminProjects";
import AdminSettings from "@/admin/pages/AdminSettings";
import AdminActivityLogs from "@/admin/pages/AdminActivityLogs";
import AdminSystemHealth from "@/admin/pages/AdminSystemHealth";
import AdminTeamRoles from "@/admin/pages/AdminTeamRoles";
import AdminWallets from "@/admin/pages/AdminWallets";
import AdminBroadcasts from "@/admin/pages/AdminBroadcasts";

function AdminRoute({ component: Component }) {
  return (
    <AdminLayout>
      <ErrorBoundary>
        <Component />
      </ErrorBoundary>
    </AdminLayout>
  );
}

function AdminLoginRoute() {
  return (
    <ErrorBoundary>
      <AdminLogin />
    </ErrorBoundary>
  );
}

function AdminPasswordResetRoute() {
  return (
    <ErrorBoundary>
      <PasswordResetPage admin />
    </ErrorBoundary>
  );
}

function AdminSetupRoute() {
  return (
    <ErrorBoundary>
      <PasswordResetPage admin />
    </ErrorBoundary>
  );
}

function renderMsimamiziRoutes(prefix = "") {
  const p = (sub) => {
    if (!prefix) return sub;
    return sub === "/" ? prefix : `${prefix}${sub}`;
  };
  return [
    <Route key={`${prefix}-login`} path={p("/login")} component={AdminLoginRoute} />,
    <Route key={`${prefix}-reset-password`} path={p("/reset-password")} component={AdminPasswordResetRoute} />,
    <Route key={`${prefix}-setup`} path={p("/setup")} component={AdminSetupRoute} />,
    <Route key={`${prefix}-home`} path={p("/")}>{() => <AdminRoute component={AdminDashboard} />}</Route>,
    <Route key={`${prefix}-user-edit`} path={p("/users/:id/edit")}>{(params) => <AdminRoute component={() => <AdminUserEdit id={params.id} />} />}</Route>,
    <Route key={`${prefix}-user-new`} path={p("/users/new")}>{() => <AdminRoute component={AdminUserNew} />}</Route>,
    <Route key={`${prefix}-user-password`} path={p("/users/:id/password")}>{(params) => <AdminRoute component={() => <AdminUserPassword id={params.id} />} />}</Route>,
    <Route key={`${prefix}-user-notify`} path={p("/users/:id/notify")}>{(params) => <AdminRoute component={() => <AdminUserNotify id={params.id} />} />}</Route>,
    <Route key={`${prefix}-user-kyc`} path={p("/users/:id/kyc")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="kyc" />} />}</Route>,
    <Route key={`${prefix}-user-properties`} path={p("/users/:id/properties")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="properties" />} />}</Route>,
    <Route key={`${prefix}-user-units`} path={p("/users/:id/units")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="units" />} />}</Route>,
    <Route key={`${prefix}-user-invoices`} path={p("/users/:id/invoices")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="invoices" />} />}</Route>,
    <Route key={`${prefix}-user-maintenance`} path={p("/users/:id/maintenance")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="maintenance" />} />}</Route>,
    <Route key={`${prefix}-user-documents`} path={p("/users/:id/documents")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="documents" />} />}</Route>,
    <Route key={`${prefix}-user-activity`} path={p("/users/:id/activity-logs")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="activity" />} />}</Route>,
    <Route key={`${prefix}-user-tenant-detail`} path={p("/users/:id/tenants/:tenantId")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="tenants" detailId={params.tenantId} />} />}</Route>,
    <Route key={`${prefix}-user-tenants`} path={p("/users/:id/tenants")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="tenants" />} />}</Route>,
    <Route key={`${prefix}-user-payment-detail`} path={p("/users/:id/payments/:paymentId")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="payments" detailId={params.paymentId} />} />}</Route>,
    <Route key={`${prefix}-user-payments`} path={p("/users/:id/payments")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="payments" />} />}</Route>,
    <Route key={`${prefix}-user-subscriptions`} path={p("/users/:id/subscriptions")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="subscriptions" />} />}</Route>,
    <Route key={`${prefix}-user-security`} path={p("/users/:id/security")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="security" />} />}</Route>,
    <Route key={`${prefix}-user-support`} path={p("/users/:id/support")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="support" />} />}</Route>,
    <Route key={`${prefix}-user-controls`} path={p("/users/:id/controls")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="controls" />} />}</Route>,
    <Route key={`${prefix}-user-detail`} path={p("/users/:id")}>{(params) => <AdminRoute component={() => <AdminUserDetail id={params.id} section="overview" />} />}</Route>,
    <Route key={`${prefix}-users`} path={p("/users")}>{() => <AdminRoute component={AdminUsers} />}</Route>,
    <Route key={`${prefix}-prop-detail`} path={p("/properties/:id")}>{(params) => <AdminRoute component={() => <AdminPropertyDetail id={params.id} />} />}</Route>,
    <Route key={`${prefix}-props`} path={p("/properties")}>{() => <AdminRoute component={AdminProperties} />}</Route>,
    <Route key={`${prefix}-tenants`} path={p("/tenants")}>{() => <Redirect to={p("/properties?tab=tenants")} />}</Route>,
    <Route key={`${prefix}-pay-detail`} path={p("/payments/:id")}>{(params) => <AdminRoute component={() => <AdminPaymentDetail id={params.id} />} />}</Route>,
    <Route key={`${prefix}-payments`} path={p("/payments")}>{() => <AdminRoute component={AdminPayments} />}</Route>,
    <Route key={`${prefix}-sub-plan-new`} path={p("/subscriptions/plans/new")}>{() => <AdminRoute component={() => <AdminSubscriptionPlanForm mode="create" />} />}</Route>,
    <Route key={`${prefix}-sub-plan-edit`} path={p("/subscriptions/plans/:id/edit")}>{(params) => <AdminRoute component={() => <AdminSubscriptionPlanForm mode="edit" id={params.id} />} />}</Route>,
    <Route key={`${prefix}-sub-override`} path={p("/subscriptions/override/:landlordId")}>{(params) => <AdminRoute component={() => <AdminSubscriptionOverride landlordId={params.landlordId} />} />}</Route>,
    <Route key={`${prefix}-subs`} path={p("/subscriptions")}>{() => <AdminRoute component={AdminSubscriptions} />}</Route>,
    <Route key={`${prefix}-reports`} path={p("/reports")}>{() => <AdminRoute component={AdminReports} />}</Route>,
    <Route key={`${prefix}-support-log`} path={p("/support/log")}>{() => <AdminRoute component={AdminSupportLog} />}</Route>,
    <Route key={`${prefix}-support-detail`} path={p("/support/:id")}>{(params) => <AdminRoute component={() => <AdminSupportDetail id={params.id} />} />}</Route>,
    <Route key={`${prefix}-support`} path={p("/support")}>{() => <AdminRoute component={AdminSupport} />}</Route>,
    <Route key={`${prefix}-blogs`} path={p("/blogs")}>{() => <AdminRoute component={AdminBlogs} />}</Route>,
    <Route key={`${prefix}-projects`} path={p("/projects")}>{() => <AdminRoute component={AdminProjects} />}</Route>,
    <Route key={`${prefix}-settings`} path={p("/settings")}>{() => <AdminRoute component={AdminSettings} />}</Route>,
    <Route key={`${prefix}-system-health`} path={p("/system-health")}>{() => <AdminRoute component={AdminSystemHealth} />}</Route>,
    <Route key={`${prefix}-team`} path={p("/team")}>{() => <AdminRoute component={AdminTeamRoles} />}</Route>,
    <Route key={`${prefix}-wallets`} path={p("/wallets")}>{() => <AdminRoute component={AdminWallets} />}</Route>,
    <Route key={`${prefix}-broadcasts`} path={p("/broadcasts")}>{() => <AdminRoute component={AdminBroadcasts} />}</Route>,
    <Route key={`${prefix}-activity`} path={p("/activity")}>{() => <AdminRoute component={AdminActivityLogs} />}</Route>
  ];
}

function PrivateRoute({ component: Component, ...rest }) {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();

  const isSuperAdmin = Boolean(user?.isSuperAdmin || ["superadmin", "SUPER_ADMIN"].includes(user?.role));
  const { data: subState } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: api.getMySubscription,
    enabled: Boolean(user && user.hasCompletedOnboarding !== false && !isSuperAdmin && user.role !== "tenant"),
    staleTime: 60_000,
    retry: false
  });

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#f4f6fa] dark:bg-slate-950 text-slate-600 dark:text-slate-300 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#2546e8]" />
        <p className="text-sm font-medium">Loading workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  // Block full user interface until onboarding questions are answered
  if (user.hasCompletedOnboarding === false) {
    return (
      <ErrorBoundary>
        <OnboardingWizard
          onComplete={() => {
            queryClient.invalidateQueries();
          }}
        />
      </ErrorBoundary>
    );
  }

  // Lock system after 14-day trial / subscription expires until paid in Billing
  if (subState?.isLocked && !location.startsWith("/billing")) {
    return <Redirect to="/billing" />;
  }

  return (
    <AppLayout>
      <ErrorBoundary>
        <Component />
      </ErrorBoundary>
    </AppLayout>
  );
}
function LegacyRouter() {
  if (isMsimamiziHost()) {
    return (
      <Switch>
        <Route path="/support/reply/:ticketNumber/:replyToken" component={PublicSupportReply} />
        {renderMsimamiziRoutes("")}
        <Route>{() => <Redirect to="/" />}</Route>
      </Switch>
    );
  }

  return (<Switch>
    {/* Local dev mount for standalone msimamizi testing */}
    {isLocalDevHost() && renderMsimamiziRoutes("/msimamizi")}

    {/* Public Marketing, Support Thread & Auth Pages */}
    <Route path="/support/reply/:ticketNumber/:replyToken" component={PublicSupportReply} />
    <Route path="/" component={HomePage} />
    <Route path="/home" component={HomePage} />
    <Route path="/about" component={AboutPage} />
    <Route path="/features" component={FeaturesPage} />
    <Route path="/pricing" component={PricingPage} />
    <Route path="/how-it-works" component={HowItWorksPage} />
    <Route path="/contact" component={ContactPage} />
    <Route path="/faqs" component={FaqsPage} />
    <Route path="/landlord" component={LandlordPage} />
    <Route path="/property-managers" component={PropertyManagersPage} />
    <Route path="/login" component={LoginPage} />
    <Route path="/signup" component={LoginPage} />
    <Route path="/register" component={LoginPage} />
    <Route path="/reset-password" component={PasswordResetPage} />

    {/* Protected Routes */}
    <Route path="/dashboard">
      {() => <PrivateRoute component={Dashboard} />}
    </Route>
    <Route path="/financials/invoices">
      {() => <PrivateRoute component={InvoicesPage} />}
    </Route>
    <Route path="/financials/payments">
      {() => <PrivateRoute component={PaymentsPage} />}
    </Route>
    <Route path="/financials/expenses">
      {() => <PrivateRoute component={ExpensesPage} />}
    </Route>
    <Route path="/properties">
      {() => <PrivateRoute component={PropertiesPage} />}
    </Route>
    <Route path="/units">
      {() => <PrivateRoute component={UnitsPage} />}
    </Route>
    <Route path="/utilities">
      {() => <PrivateRoute component={UtilitiesPage} />}
    </Route>
    <Route path="/property-grouping">
      {() => <PrivateRoute component={PropertyGroupingPage} />}
    </Route>
    <Route path="/maintenance">
      {() => <PrivateRoute component={MaintenancePage} />}
    </Route>
    <Route path="/tenants">
      {() => <PrivateRoute component={TenantsPage} />}
    </Route>
    <Route path="/payments">
      {() => <PrivateRoute component={PaymentsPageLegacy} />}
    </Route>
    <Route path="/expenses">
      {() => <PrivateRoute component={ExpensesPageLegacy} />}
    </Route>
    <Route path="/settings">
      {() => <PrivateRoute component={SettingsPage} />}
    </Route>
    <Route path="/reminders">
      {() => <PrivateRoute component={RemindersPage} />}
    </Route>
    <Route path="/activity-logs">
      {() => <PrivateRoute component={ActivityLogsPage} />}
    </Route>
    <Route path="/reports">
      {() => <PrivateRoute component={StatementsPage} />}
    </Route>
    <Route path="/reports/statements">
      {() => <PrivateRoute component={StatementsPage} />}
    </Route>
    <Route path="/reports/insights">
      {() => <PrivateRoute component={InsightsPage} />}
    </Route>
    <Route path="/activity-logs">
      {() => <PrivateRoute component={ActivityLogsPage} />}
    </Route>
    <Route path="/documents">
      {() => <PrivateRoute component={DocumentsPage} />}
    </Route>
    <Route path="/privacy" component={PrivacyPolicy} />
    <Route path="/terms" component={TermsOfService} />
    <Route path="/support">
      {() => <PrivateRoute component={Support} />}
    </Route>
    <Route path="/billing">
      {() => <PrivateRoute component={BillingDashboardPage} />}
    </Route>
    <Route path="/sms-topup">
      {() => <PrivateRoute component={SmsTopupPage} />}
    </Route>

    <Route component={NotFound} />
  </Switch>);
}

function Router() {
  if (isMsimamiziHost()) {
    return <LegacyRouter />;
  }

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <BrowserRoute path="/" element={<HomePage />} />
        <BrowserRoute path="/home" element={<BrowserNavigate to="/" replace />} />
        <BrowserRoute path="/features" element={<FeaturesPage />} />
        <BrowserRoute path="/how-it-works" element={<HowItWorksPage />} />
        <BrowserRoute path="/pricing" element={<PricingPage />} />
        <BrowserRoute path="/about" element={<AboutPage />} />
        <BrowserRoute path="/contact" element={<ContactPage />} />
        <BrowserRoute path="*" element={<LegacyRouteBridge />} />
      </Routes>
    </BrowserRouter>
  );
}

function LegacyRouteBridge() {
  const { pathname } = useBrowserLocation();
  return <LegacyRouter key={pathname} />;
}
function App() {
  return (<ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Router />
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>);
}
export default App;
