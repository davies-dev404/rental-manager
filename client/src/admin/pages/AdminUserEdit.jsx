import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Loader2, Save, Edit3 } from "lucide-react";

export default function AdminUserEdit({ id }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: userDetail, isLoading } = useQuery({
    queryKey: ["admin-user-detail", id],
    queryFn: () => adminService.getUserDetail(id),
    enabled: Boolean(id)
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    companyName: "",
    address: "",
    kraPin: ""
  });

  useEffect(() => {
    if (userDetail?.user) {
      const u = userDetail.user;
      setForm({
        name: u.name || "",
        email: u.email || "",
        phone: u.phone || "",
        companyName: u.companyName || "",
        address: u.address || "",
        kraPin: u.kraPin || ""
      });
    }
  }, [userDetail?.user]);

  const saveMutation = useMutation({
    mutationFn: (payload) => adminService.updateUserProfile(id, payload),
    onSuccess: () => {
      toast({ title: "User Updated", description: "User profile details saved." });
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setLocation(adminHref(`/users/${id}`));
    },
    onError: (err) => toast({ variant: "destructive", title: "Update Failed", description: err.message })
  });

  if (isLoading) {
    return (
      <div className="py-16 flex items-center justify-center text-xs text-slate-500 gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#00a99d]" /> Loading user profile...
      </div>
    );
  }

  const u = userDetail?.user;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLocation(adminHref(`/users/${id}`))}
          className="h-8.5 text-xs rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Profile
        </Button>
      </div>

      <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-base font-bold text-[#0d2240] dark:text-white flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-[#00a99d]" /> Edit User Details
          </CardTitle>
          {u && (
            <p className="text-xs text-slate-500">{u.name} · {u.email}</p>
          )}
        </CardHeader>
        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate(form);
            }}
            className="space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Full Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Email Address *</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Phone Number</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Company / Agency</Label>
                <Input
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">KRA PIN</Label>
                <Input
                  value={form.kraPin}
                  onChange={(e) => setForm({ ...form, kraPin: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Physical Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLocation(adminHref(`/users/${id}`))}
                className="h-9 text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saveMutation.isPending}
                className="bg-[#0d2240] hover:bg-[#16385E] text-white h-9 text-xs rounded-xl cursor-pointer"
              >
                {saveMutation.isPending ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
