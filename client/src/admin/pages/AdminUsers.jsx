import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import DataTable from "../components/DataTable";
import ResetPasswordDialog from "../components/user360/ResetPasswordDialog";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Search,
  Eye,
  Trash2,
  Pencil,
  Lock,
  Phone,
  Mail,
  Building2,
  MapPin,
  Loader2,
  UserCheck
} from "lucide-react";

const STATUS_BADGE = {
  active: "bg-[#00a99d]/15 text-[#00a99d] border-[#00a99d]/30",
  suspended: "bg-rose-100 text-rose-700 border-rose-200",
  pending_verification: "bg-amber-100 text-amber-700 border-amber-200",
  deactivated: "bg-slate-200 text-slate-700 border-slate-300"
};

function formatRoleLabel(role, isSuperAdmin) {
  const r = String(role || "").toLowerCase();
  if (isSuperAdmin || r === "superadmin") return "Super Admin";
  if (r === "admin" || r === "landlord") return "Landlord";
  if (r === "caretaker") return "Caretaker";
  if (r === "tenant") return "Tenant";
  return role || "Landlord";
}

export default function AdminUsers() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [confirmCleanup, setConfirmCleanup] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", companyName: "", address: "", kraPin: "" });
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [detailsTarget, setDetailsTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", search, role, status, page],
    queryFn: () => adminService.getUsers({ search, role, status, page, limit: 15 })
  });

  const cleanupTestsMutation = useMutation({
    mutationFn: () => adminService.cleanupTestAccounts(["kipsoidavis@gmail.com"]),
    onSuccess: (res) => {
      toast({
        title: "Test Accounts Cleaned",
        description: `Removed ${res.deletedUsers || 0} old test account(s) & ${res.deletedProperties || 0} test properties. Active landlord: kipsoidavis@gmail.com.`
      });
      setConfirmCleanup(false);
      queryClient.invalidateQueries();
    },
    onError: (err) => toast({ variant: "destructive", title: "Cleanup Failed", description: err.message })
  });

  const editUserMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.updateUserProfile(id, payload),
    onSuccess: () => {
      toast({ title: "User Updated", description: "Account details saved cleanly." });
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Update Failed", description: err.message })
  });

  const passwordMutation = useMutation({
    mutationFn: ({ id, newPassword, confirmPassword }) =>
      adminService.performUserAccountAction(id, { action: "set_password", newPassword, confirmPassword }),
    onSuccess: (res) => {
      toast({ title: "Password Updated", description: res?.message || "Password reset completed." });
      setPasswordTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Password Reset Failed", description: err.message })
  });

  const openEditModal = (u) => {
    setEditTarget(u);
    setEditForm({
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      companyName: u.companyName || "",
      address: u.address || "",
      kraPin: u.kraPin || ""
    });
  };

  const columns = [
    {
      key: "name",
      label: "User Name & Email",
      render: (u) => (
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => setLocation(adminHref(`/users/${u._id}`))}
            className="font-bold text-[#0d2240] dark:text-white hover:text-[#00a99d] hover:underline text-left cursor-pointer block truncate"
          >
            {u.name}
          </button>
          <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
        </div>
      )
    },
    {
      key: "role",
      label: "Role",
      render: (u) => <Badge variant="outline" className="text-[10px]">{formatRoleLabel(u.role, u.isSuperAdmin)}</Badge>
    },
    {
      key: "accountStatus",
      label: "Status",
      render: (u) => (
        <Badge variant="outline" className={`text-[10px] capitalize ${STATUS_BADGE[u.accountStatus] || ""}`}>
          {String(u.accountStatus || "active").replace(/_/g, " ")}
        </Badge>
      )
    },
    {
      key: "subscription",
      label: "Subscription",
      render: (u) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            {u.entitlement?.planName || u.subscription?.planName || u.subscriptionTier || "Starter"}
          </p>
          <p className="text-[10px] text-slate-500 capitalize">
            {u.entitlement?.status || u.subscription?.status || "trial"}
          </p>
        </div>
      )
    },
    {
      key: "portfolio",
      label: "Portfolio",
      render: (u) => (
        <div>
          <span className="text-slate-600 dark:text-slate-300 block">
            {u.propertyCount || 0} props · {u.unitCount || 0} units · {u.tenantCount || 0} tenants
          </span>
          <span className="text-[10.5px] font-semibold text-[#00a99d]">
            KES {Number(u.revenueGenerated || 0).toLocaleString()} collected
          </span>
        </div>
      )
    },
    {
      key: "createdAt",
      label: "Registered",
      render: (u) => (
        <span className="text-slate-500">{u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-KE") : "—"}</span>
      )
    },
    {
      key: "actions",
      label: "Manage",
      align: "right",
      render: (u) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => openEditModal(u)}
            className="h-7 px-2 text-[11px] cursor-pointer rounded-lg"
            title="Edit User"
          >
            <Pencil className="w-3 h-3 mr-1" /> Edit
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPasswordTarget(u)}
            className="h-7 px-2 text-[11px] cursor-pointer rounded-lg"
            title="Edit / Reset Password"
            aria-label={`Reset password for ${u.name}`}
          >
            <Lock className="w-3 h-3 text-[#00a99d]" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDetailsTarget(u)}
            className="h-7 px-2 text-[11px] cursor-pointer rounded-lg"
            title="User Details (incl. Phone)"
          >
            <Eye className="w-3 h-3 mr-1" /> Details
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLocation(adminHref(`/users/${u._id}`))}
            className="h-7 px-2 text-[11px] bg-[#0d2240] text-white border-[#0d2240] hover:bg-[#16385E] cursor-pointer rounded-lg"
            title="Open Full User 360"
          >
            360°
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Subscriber &amp; User Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect user emails and phone numbers, edit details, reset passwords, and open full 360° accounts.
          </p>
        </div>
        {(data?.items?.length || 0) > 1 && !confirmCleanup && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmCleanup(true)}
            className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer shrink-0 rounded-xl"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            Keep Only kipsoidavis@gmail.com
          </Button>
        )}
      </div>

      {confirmCleanup && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <p className="text-rose-900 dark:text-rose-200 font-medium">
            Remove all other test user accounts and test properties permanently while keeping <strong>kipsoidavis@gmail.com</strong>?
          </p>
          <div className="flex gap-2 shrink-0">
            <Button
              size="sm"
              disabled={cleanupTestsMutation.isPending}
              onClick={() => cleanupTestsMutation.mutate()}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs cursor-pointer"
            >
              {cleanupTestsMutation.isPending ? "Cleaning..." : "Confirm Purge"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmCleanup(false)} className="text-xs cursor-pointer">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, email or phone..."
            className="pl-8 h-8.5 text-xs"
          />
        </div>
        <select
          value={role}
          onChange={(e) => { setRole(e.target.value); setPage(1); }}
          className="h-8.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
        >
          <option value="all">All Subscriber Roles</option>
          <option value="admin">Admin / Landlord</option>
          <option value="landlord">Landlord</option>
          <option value="manager">Property Manager</option>
          <option value="caretaker">Caretaker</option>
          <option value="tenant">Tenant</option>
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="h-8.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="deactivated">Deactivated</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        pagination={data?.pagination}
        onPageChange={setPage}
        emptyMessage="No subscribers match the selected filters."
      />

      {/* Inline Edit User Dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#0d2240] dark:text-white">Edit User Details</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (editTarget) editUserMutation.mutate({ id: editTarget._id, payload: editForm });
            }}
            className="space-y-3 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Full Name *</Label>
                <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email Address *</Label>
                <Input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Phone Number</Label>
                <Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Company / Agency</Label>
                <Input value={editForm.companyName} onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">KRA PIN</Label>
                <Input value={editForm.kraPin} onChange={(e) => setEditForm({ ...editForm, kraPin: e.target.value })} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Physical Address</Label>
                <Input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className="h-8.5 text-xs" />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditTarget(null)} className="text-xs rounded-xl cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={editUserMutation.isPending} className="bg-[#0d2240] text-white text-xs rounded-xl cursor-pointer">
                {editUserMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Minimal Password Reset Dialog (Lock button) */}
      <ResetPasswordDialog
        open={Boolean(passwordTarget)}
        onOpenChange={(o) => !o && setPasswordTarget(null)}
        user={passwordTarget}
        isPending={passwordMutation.isPending}
        onSubmit={async ({ newPassword, confirmPassword }) => {
          if (passwordTarget) {
            await passwordMutation.mutateAsync({ id: passwordTarget._id, newPassword, confirmPassword });
          }
        }}
      />

      {/* User Details Modal (including Phone Numbers & Business Metadata) */}
      <Dialog open={Boolean(detailsTarget)} onOpenChange={(o) => !o && setDetailsTarget(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#0d2240] dark:text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#00a99d]" /> User Details
            </DialogTitle>
          </DialogHeader>
          {detailsTarget && (
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm text-[#0d2240] dark:text-white">{detailsTarget.name}</span>
                  <Badge variant="outline" className={`text-[10px] capitalize ${STATUS_BADGE[detailsTarget.accountStatus] || ""}`}>
                    {String(detailsTarget.accountStatus || "active").replace(/_/g, " ")}
                  </Badge>
                </div>
                <div className="space-y-1.5 text-slate-600 dark:text-slate-300 pt-1">
                  <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-[#00a99d]" /> {detailsTarget.email}</p>
                  <p className="flex items-center gap-2 font-semibold text-[#0d2240] dark:text-white">
                    <Phone className="w-3.5 h-3.5 text-[#00a99d]" /> {detailsTarget.phone || "No phone number"}
                  </p>
                  <p className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[#00a99d]" /> {detailsTarget.companyName || "Individual Landlord"}</p>
                  <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[#00a99d]" /> {detailsTarget.address || "No physical address"}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400 block">Role / Verification</span>
                  <strong>{formatRoleLabel(detailsTarget.role, detailsTarget.isSuperAdmin)} · {detailsTarget.isVerified ? "Verified" : "Unverified"}</strong>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400 block">Subscription Plan</span>
                  <strong>{detailsTarget.entitlement?.planName || detailsTarget.subscription?.planName || detailsTarget.subscriptionTier || "Starter"}</strong>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400 block">Portfolio Size</span>
                  <strong>{detailsTarget.propertyCount || 0} props · {detailsTarget.unitCount || 0} units</strong>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400 block">KRA PIN</span>
                  <strong>{detailsTarget.kraPin || "Not provided"}</strong>
                </div>
              </div>

              <DialogFooter className="pt-2 flex justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const target = detailsTarget;
                    setDetailsTarget(null);
                    setPasswordTarget(target);
                  }}
                  className="text-xs rounded-xl cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 mr-1 text-[#00a99d]" /> Reset Password
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const uid = detailsTarget._id;
                    setDetailsTarget(null);
                    setLocation(adminHref(`/users/${uid}`));
                  }}
                  className="bg-[#0d2240] text-white text-xs rounded-xl cursor-pointer"
                >
                  Open Full User 360°
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
