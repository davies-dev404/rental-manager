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
    firstName: "",
    middleName: "",
    lastName: "",
    email: "",
    phone: "",
    alternativePhone: "",
    identificationType: "national_id",
    identificationNumber: "",
    gender: "",
    dateOfBirth: "",
    county: "",
    subCounty: "",
    companyName: "",
    address: "",
    kraPin: "",
    businessRegistrationNumber: ""
  });

  useEffect(() => {
    if (userDetail?.user) {
      const u = userDetail.user;
      const nameParts = String(u.name || "").trim().split(/\s+/).filter(Boolean);
      setForm({
        firstName: u.firstName || nameParts[0] || "",
        middleName: u.middleName || (u.firstName ? "" : nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : ""),
        lastName: u.lastName || (u.firstName ? "" : nameParts.length > 1 ? nameParts[nameParts.length - 1] : ""),
        email: u.email || "",
        phone: u.phone || "",
        alternativePhone: u.alternativePhone || "",
        identificationType: u.identificationType || "national_id",
        identificationNumber: u.identificationNumber || "",
        gender: u.gender || "",
        dateOfBirth: u.dateOfBirth ? new Date(u.dateOfBirth).toISOString().slice(0, 10) : "",
        county: u.county || "",
        subCounty: u.subCounty || "",
        companyName: u.companyName || "",
        address: u.address || "",
        kraPin: u.kraPin || "",
        businessRegistrationNumber: u.businessRegistrationNumber || ""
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
              saveMutation.mutate({
                ...form,
                name: [form.firstName, form.middleName, form.lastName].filter(Boolean).join(" ")
              });
            }}
            className="space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">First Name *</Label>
                <Input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Middle Name</Label>
                <Input
                  value={form.middleName}
                  onChange={(e) => setForm({ ...form, middleName: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Last Name *</Label>
                <Input
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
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
                <Label className="text-xs">Alternative Phone</Label>
                <Input
                  value={form.alternativePhone}
                  onChange={(e) => setForm({ ...form, alternativePhone: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Identification Type</Label>
                <select
                  value={form.identificationType}
                  onChange={(e) => setForm({ ...form, identificationType: e.target.value })}
                  className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
                >
                  <option value="national_id">National ID</option>
                  <option value="passport">Passport</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">ID / Passport Number</Label>
                <Input
                  value={form.identificationNumber}
                  onChange={(e) => setForm({ ...form, identificationNumber: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Gender</Label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
                >
                  <option value="">Not specified</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Date of Birth</Label>
                <Input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">County</Label>
                <Input
                  value={form.county}
                  onChange={(e) => setForm({ ...form, county: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Sub-county</Label>
                <Input
                  value={form.subCounty}
                  onChange={(e) => setForm({ ...form, subCounty: e.target.value })}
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
                <Label className="text-xs">Business Registration Number</Label>
                <Input
                  value={form.businessRegistrationNumber}
                  onChange={(e) => setForm({ ...form, businessRegistrationNumber: e.target.value })}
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
