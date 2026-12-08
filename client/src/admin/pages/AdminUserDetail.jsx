import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  LayoutDashboard,
  UserCheck,
  Building2,
  Users,
  CreditCard,
  Award,
  ShieldCheck,
  LifeBuoy,
  SlidersHorizontal,
  ArrowLeft,
  RefreshCw,
  Home,
  ReceiptText,
  Wrench,
  FileText,
  History
} from "lucide-react";

import User360Header from "../components/user360/User360Header";
import OverviewTab from "../components/user360/OverviewTab";
import KycTab from "../components/user360/KycTab";
import PropertiesTab from "../components/user360/PropertiesTab";
import TenantsTab from "../components/user360/TenantsTab";
import PaymentsTab from "../components/user360/PaymentsTab";
import SubscriptionsTab from "../components/user360/SubscriptionsTab";
import SecurityAuditTab from "../components/user360/SecurityAuditTab";
import SupportTab from "../components/user360/SupportTab";
import ControlsTab from "../components/user360/ControlsTab";
import {
  ActivityTab,
  DocumentsTab,
  InvoicesTab,
  MaintenanceTab,
  UnitsTab
} from "../components/user360/PortfolioTabs";

function User360Skeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-16 rounded-xl bg-white border border-[#E1E7EF]" />
      <div className="h-11 rounded-xl bg-white border border-[#E1E7EF]" />
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-white border border-[#E1E7EF]" />
        ))}
      </div>
      <div className="h-72 rounded-xl bg-white border border-[#E1E7EF]" />
    </div>
  );
}

export default function AdminUserDetail({ id, section = "overview", detailId = null }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [globalSearch, setGlobalSearch] = useState("");
  const activeSection = section || "overview";

  const {
    data: userDetail,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ["admin-user-detail", id],
    queryFn: () => adminService.getUserDetail(id),
    enabled: Boolean(id)
  });

  const invalidateUser = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-user-detail", id] });
    queryClient.invalidateQueries({ queryKey: ["admin-user-security", id] });
    queryClient.invalidateQueries({ queryKey: ["admin-user-support", id] });
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
  };

  const statusMutation = useMutation({
    mutationFn: (payload) => adminService.updateUserStatus(id, payload),
    onSuccess: (res) => {
      toast({
        title: "Account Status Updated",
        description: `${res.user?.email} is now ${(res.user?.accountStatus || "").replace(/_/g, " ")}.`
      });
      invalidateUser();
    },
    onError: (err) => toast({ variant: "destructive", title: "Action Failed", description: err.message })
  });

  const accountActionMutation = useMutation({
    mutationFn: (payload) => adminService.performUserAccountAction(id, payload),
    onSuccess: (res) => {
      toast({ title: "Security Action Completed", description: res?.message || "Account updated." });
      invalidateUser();
    },
    onError: (err) => toast({ variant: "destructive", title: "Action Failed", description: err.message })
  });

  const handleExport = async (format) => {
    try {
      await adminService.exportUserData(id, format);
      toast({ title: "Export Ready", description: `Downloaded User 360 data (${format.toUpperCase()}).` });
    } catch (err) {
      toast({ variant: "destructive", title: "Export Failed", description: err.message });
    }
  };

  if (isLoading) {
    return <User360Skeleton />;
  }

  if (isError) {
    return (
      <Card className="p-8 text-center space-y-3 bg-white border-[#E1E7EF] rounded-xl">
        <p className="text-sm font-semibold text-[#DC4545]">
          {error?.message || "Failed to load landlord portfolio profile."}
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setLocation(adminHref("/users"))} className="text-xs cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Members
          </Button>
          <Button size="sm" onClick={() => refetch()} className="bg-[#102B4C] text-white text-xs cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
          </Button>
        </div>
      </Card>
    );
  }

  const u = userDetail?.user;
  if (!u) {
    return (
      <Card className="p-8 text-center space-y-3 bg-white border-[#E1E7EF] rounded-xl">
        <p className="text-sm text-[#DC4545]">Landlord profile not found.</p>
        <Button variant="outline" size="sm" onClick={() => setLocation(adminHref("/users"))} className="text-xs cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Members
        </Button>
      </Card>
    );
  }

  const summary = userDetail.summary || {};

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, path: `/users/${id}` },
    { id: "kyc", label: "KYC & Details", icon: UserCheck, path: `/users/${id}/kyc` },
    { id: "properties", label: "Properties", icon: Building2, count: summary.propertyCount, path: `/users/${id}/properties` },
    { id: "units", label: "Rental Units", icon: Home, count: summary.unitCount, path: `/users/${id}/units` },
    { id: "tenants", label: "Tenants", icon: Users, count: summary.tenantCount, path: `/users/${id}/tenants` },
    { id: "payments", label: "Payments", icon: CreditCard, count: summary.totalPaymentRecords, path: `/users/${id}/payments` },
    { id: "invoices", label: "Invoices", icon: ReceiptText, path: `/users/${id}/invoices` },
    { id: "maintenance", label: "Maintenance", icon: Wrench, path: `/users/${id}/maintenance` },
    { id: "documents", label: "Documents", icon: FileText, count: u.documents?.length || 0, path: `/users/${id}/documents` },
    { id: "activity", label: "Activity Logs", icon: History, count: userDetail.activityLogs?.length || 0, path: `/users/${id}/activity-logs` },
    { id: "subscriptions", label: "Subscriptions", icon: Award, path: `/users/${id}/subscriptions` },
    { id: "security", label: "Security & Audit", icon: ShieldCheck, count: userDetail.securityAlerts?.length || 0, path: `/users/${id}/security` },
    { id: "support", label: "Support", icon: LifeBuoy, count: summary.supportTicketCount, path: `/users/${id}/support` },
    { id: "controls", label: "Controls", icon: SlidersHorizontal, path: `/users/${id}/controls` }
  ];

  const navigateToSection = (targetId) => {
    const found = navItems.find((item) => item.id === targetId);
    setLocation(adminHref(found ? found.path : `/users/${id}`));
  };

  const isMutating = statusMutation.isPending || accountActionMutation.isPending;

  return (
    <div className="space-y-4">
      {/* Compact Horizontal Landlord Bar */}
      <User360Header
        user={u}
        activeSection={activeSection}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
      />

      {/* Horizontal Route-Based Navigation Strip (Every section opens on its own page) */}
      <div className="bg-white dark:bg-slate-900 border border-[#E1E7EF] dark:border-slate-800 rounded-xl shadow-xs p-1.5 overflow-x-auto">
        <nav className="flex items-center gap-1 min-w-max" aria-label="Landlord 360 Navigation">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLocation(adminHref(tab.path))}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#102B4C] text-white shadow-2xs"
                    : "text-[#738197] hover:text-[#152238] hover:bg-[#F4F6FA] dark:hover:bg-slate-800"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-[#00B8B0]" : ""}`} />
                <span>{tab.label}</span>
                {typeof tab.count === "number" && tab.count > 0 && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? "bg-white/15 text-white" : "bg-[#F4F6FA] text-[#152238]"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Dedicated Route Page Content */}
      {activeSection === "overview" && (
        <OverviewTab userDetail={userDetail} globalSearch={globalSearch} onSelectTab={navigateToSection} />
      )}
      {activeSection === "kyc" && (
        <KycTab
          userDetail={userDetail}
          onAccountAction={(payload) => accountActionMutation.mutateAsync(payload)}
          isMutating={isMutating}
        />
      )}
      {activeSection === "properties" && (
        <PropertiesTab userId={id} globalSearch={globalSearch} onNavigateToTab={navigateToSection} />
      )}
      {activeSection === "units" && <UnitsTab userDetail={userDetail} globalSearch={globalSearch} />}
      {activeSection === "tenants" && <TenantsTab userId={id} globalSearch={globalSearch} selectedTenantId={detailId} />}
      {activeSection === "payments" && <PaymentsTab userId={id} globalSearch={globalSearch} inspectPaymentId={detailId} />}
      {activeSection === "invoices" && <InvoicesTab userId={id} />}
      {activeSection === "maintenance" && <MaintenanceTab userDetail={userDetail} />}
      {activeSection === "documents" && <DocumentsTab user={u} />}
      {activeSection === "activity" && <ActivityTab userDetail={userDetail} />}
      {activeSection === "subscriptions" && <SubscriptionsTab userId={id} />}
      {activeSection === "security" && <SecurityAuditTab userId={id} />}
      {activeSection === "support" && <SupportTab userId={id} userEmail={u.email} />}
      {activeSection === "controls" && (
        <ControlsTab
          user={u}
          onUpdateStatus={(payload) => statusMutation.mutateAsync(payload)}
          onAccountAction={(payload) => accountActionMutation.mutateAsync(payload)}
          onExportData={handleExport}
          isMutating={isMutating}
        />
      )}
    </div>
  );
}
