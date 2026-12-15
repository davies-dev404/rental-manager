import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  UserCog,
  ShieldCheck,
  Plus,
  Check,
  Loader2,
  Eye,
  Trash2
} from "lucide-react";

const PERMISSION_LABELS = {
  can_view_dashboard: "View Dashboard",
  can_manage_users: "Manage Landlords",
  can_view_transactions: "View Transactions & Recon",
  can_manage_subscriptions: "Manage Subscriptions",
  can_manage_support: "Manage Support Desk",
  can_manage_content: "Manage Blogs & Projects",
  can_manage_settings: "Platform Settings",
  can_manage_team: "Manage Team & Roles",
  can_impersonate: "Impersonate Landlord Portal"
};

export default function AdminTeamRoles() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("members");
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const [memberForm, setMemberForm] = useState({ name: "", email: "", phone: "", password: "", adminRoleId: "" });
  const [roleForm, setRoleForm] = useState({ name: "", description: "", permissions: { can_view_dashboard: true, can_manage_support: true } });

  const { data: rolesData, isLoading: rolesLoading } = useQuery({
    queryKey: ["admin-team-roles"],
    queryFn: () => adminService.getTeamRoles()
  });

  const { data: membersData, isLoading: membersLoading } = useQuery({
    queryKey: ["admin-team-members"],
    queryFn: () => adminService.getTeamMembers()
  });

  const { data: impLogsData, isLoading: impLogsLoading } = useQuery({
    queryKey: ["admin-impersonation-logs"],
    queryFn: () => adminService.getImpersonationLogs()
  });

  const roles = rolesData?.roles || [];
  const members = membersData?.members || [];
  const impLogs = impLogsData?.logs || [];

  const createMemberMutation = useMutation({
    mutationFn: (payload) => adminService.createTeamMember(payload),
    onSuccess: () => {
      toast({ title: "Team member added", description: "Administrator account is now active." });
      queryClient.invalidateQueries({ queryKey: ["admin-team-members"] });
      setAddMemberOpen(false);
      setMemberForm({ name: "", email: "", phone: "", password: "", adminRoleId: "" });
    },
    onError: (err) => toast({ variant: "destructive", title: "Failed", description: err.message })
  });

  const updateMemberMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.updateTeamMember(id, payload),
    onSuccess: () => {
      toast({ title: "Member updated" });
      queryClient.invalidateQueries({ queryKey: ["admin-team-members"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Update failed", description: err.message })
  });

  const createRoleMutation = useMutation({
    mutationFn: (payload) => adminService.createTeamRole(payload),
    onSuccess: () => {
      toast({ title: "Role created" });
      queryClient.invalidateQueries({ queryKey: ["admin-team-roles"] });
      setAddRoleOpen(false);
      setRoleForm({ name: "", description: "", permissions: { can_view_dashboard: true, can_manage_support: true } });
    },
    onError: (err) => toast({ variant: "destructive", title: "Failed", description: err.message })
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.updateTeamRole(id, payload),
    onSuccess: () => {
      toast({ title: "Role permissions saved" });
      queryClient.invalidateQueries({ queryKey: ["admin-team-roles"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Failed", description: err.message })
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (id) => adminService.deleteTeamRole(id),
    onSuccess: () => {
      toast({ title: "Role deleted" });
      queryClient.invalidateQueries({ queryKey: ["admin-team-roles"] });
    },
    onError: (err) => toast({ variant: "destructive", title: "Delete failed", description: err.message })
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCog className="w-5 h-5 text-[#059669]" />
            Team &amp; Roles
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Delegate support, finance, and content permissions across Msimamizi staff and audit portal impersonation sessions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddRoleOpen(true)}
            className="text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" /> New Role
          </Button>
          <Button
            size="sm"
            onClick={() => setAddMemberOpen(true)}
            className="bg-[#0d2240] hover:bg-[#132d4a] text-white text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Team Member
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: "members", label: `Team Members (${members.length})` },
          { id: "roles", label: `Roles & Permissions (${roles.length})` },
          { id: "impersonation", label: `Impersonation Audit (${impLogs.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "border-[#059669] text-[#059669]"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Members Tab */}
      {activeTab === "members" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {membersLoading ? (
            <div className="p-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10.5px]">
                  <tr>
                    <th className="px-4 py-3">Administrator</th>
                    <th className="px-4 py-3">Assigned Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last Active</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {members.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{m.name}</p>
                        <p className="text-[11px] text-slate-500">{m.email}{m.phone ? ` · ${m.phone}` : ""}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${m.email}`}
                          value={m.adminRoleId?._id || m.assignedRole?._id || ""}
                          onChange={(e) => updateMemberMutation.mutate({ id: m._id, payload: { adminRoleId: e.target.value || null } })}
                          className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                        >
                          {roles.map((r) => (
                            <option key={r._id} value={r._id}>{r.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={m.accountStatus === "active" ? "default" : "destructive"} className="text-[10px]">
                          {m.accountStatus || "active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {m.adminLastActiveAt || m.lastLoginAt
                          ? new Date(m.adminLastActiveAt || m.lastLoginAt).toLocaleString()
                          : "Never"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-[11px] cursor-pointer"
                          onClick={() =>
                            updateMemberMutation.mutate({
                              id: m._id,
                              payload: { accountStatus: m.accountStatus === "active" ? "suspended" : "active" }
                            })
                          }
                        >
                          {m.accountStatus === "active" ? "Suspend" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Roles Tab */}
      {activeTab === "roles" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rolesLoading ? (
            <div className="p-8 flex justify-center col-span-2"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
          ) : (
            roles.map((role) => (
              <div key={role._id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#059669]" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{role.name}</h3>
                      {role.isSystem && <Badge variant="secondary" className="text-[10px]">Built-in</Badge>}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{role.description || "Custom Msimamizi role"}</p>
                  </div>
                  {!role.isSystem && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteRoleMutation.mutate(role._id)}
                      className="text-rose-500 hover:text-rose-700 h-7 w-7 p-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {Object.entries(PERMISSION_LABELS).map(([permKey, permLabel]) => {
                    const enabled = Boolean(role.permissions?.[permKey]);
                    return (
                      <button
                        key={permKey}
                        type="button"
                        disabled={role.slug === "super-admin"}
                        onClick={() => {
                          const nextPerms = { ...(role.permissions || {}), [permKey]: !enabled };
                          updateRoleMutation.mutate({ id: role._id, payload: { permissions: nextPerms } });
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] border text-left transition-colors ${
                          enabled
                            ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                            : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500"
                        } ${role.slug === "super-admin" ? "opacity-75 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        <span className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 ${enabled ? "bg-[#059669] text-white" : "border border-slate-300"}`}>
                          {enabled && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="truncate">{permLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Impersonation Audit Tab */}
      {activeTab === "impersonation" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {impLogsLoading ? (
            <div className="p-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
          ) : impLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No support impersonation sessions recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10.5px]">
                  <tr>
                    <th className="px-4 py-3">Staff Member</th>
                    <th className="px-4 py-3">Target Landlord</th>
                    <th className="px-4 py-3">Reason / Ticket</th>
                    <th className="px-4 py-3">Started / Ended</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {impLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{log.adminName}</p>
                        <p className="text-[11px] text-slate-500">{log.adminEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{log.targetLandlordName}</p>
                        <p className="text-[11px] text-slate-500">{log.targetLandlordEmail}</p>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>{log.reason}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">
                        <div>Start: {new Date(log.startedAt).toLocaleString()}</div>
                        <div>{log.endedAt ? `End: ${new Date(log.endedAt).toLocaleString()}` : `Expires: ${new Date(log.expiresAt).toLocaleString()}`}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={log.status === "active" ? "destructive" : "secondary"} className="text-[10px]">
                          {log.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Member Modal */}
      <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Msimamizi Team Member</DialogTitle>
            <DialogDescription>Create an internal administrator account and assign their role.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMemberMutation.mutate(memberForm);
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label className="text-xs">Full Name</Label>
              <Input required value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input type="email" required value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Phone (Optional for SMS OTP)</Label>
              <Input value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} placeholder="+2547..." />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Role</Label>
              <select
                value={memberForm.adminRoleId}
                onChange={(e) => setMemberForm({ ...memberForm, adminRoleId: e.target.value })}
                className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
              >
                <option value="">Super Admin (Default)</option>
                {roles.map((r) => (
                  <option key={r._id} value={r._id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Initial Password</Label>
              <Input type="password" required value={memberForm.password} onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddMemberOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMemberMutation.isPending} className="bg-[#0d2240] text-white">
                {createMemberMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                Create Member
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Role Modal */}
      <Dialog open={addRoleOpen} onOpenChange={setAddRoleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Custom Admin Role</DialogTitle>
            <DialogDescription>Define a reusable permission set for Msimamizi staff.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createRoleMutation.mutate(roleForm);
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label className="text-xs">Role Name</Label>
              <Input required value={roleForm.name} onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} placeholder="e.g. Onboarding Specialist" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Input value={roleForm.description} onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })} placeholder="Short summary of access scope" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Permissions</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {Object.entries(PERMISSION_LABELS).map(([permKey, permLabel]) => {
                  const checked = Boolean(roleForm.permissions[permKey]);
                  return (
                    <label key={permKey} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setRoleForm({
                            ...roleForm,
                            permissions: { ...roleForm.permissions, [permKey]: e.target.checked }
                          })
                        }
                      />
                      <span>{permLabel}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddRoleOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createRoleMutation.isPending} className="bg-[#0d2240] text-white">
                {createRoleMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                Create Role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
