import React, { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Loader2, UserPlus } from "lucide-react";

const INITIAL_FORM = {
  firstName: "",
  middleName: "",
  lastName: "",
  gender: "",
  dateOfBirth: "",
  identificationType: "national_id",
  identificationNumber: "",
  email: "",
  phone: "",
  alternativePhone: "",
  county: "",
  subCounty: "",
  address: "",
  accountStatus: "pending_verification",
  isVerified: false,
  companyName: "",
  kraPin: "",
  businessRegistrationNumber: ""
};

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

export default function AdminUserNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(INITIAL_FORM);

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const created = await adminService.createLandlord(payload);
      let invitationMessage = "Account created. The landlord can set a password using Forgot Password on the login page.";
      try {
        const invitation = await adminService.performUserAccountAction(created.user._id, {
          action: "send_invitation"
        });
        invitationMessage = invitation.message || invitationMessage;
      } catch (error) {
        invitationMessage = `Account created, but the password setup email could not be sent: ${error.message}`;
      }
      return { created, invitationMessage };
    },
    onSuccess: ({ created, invitationMessage }) => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-landlord-stats"] });
      toast({
        title: "Landlord Created",
        description: `${created.user.landlordCode} · ${invitationMessage}`
      });
      setLocation(adminHref(`/users/${created.user._id}`));
    },
    onError: (error) => toast({
      variant: "destructive",
      title: "Could Not Create Landlord",
      description: error.message
    })
  });

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setLocation(adminHref("/users"))}
        className="h-8 text-xs rounded-lg cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Members / Landlords
      </Button>

      <Card className="bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800 rounded-xl shadow-xs">
        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-base font-bold text-[#0B2228] dark:text-white flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#059669]" /> Add Landlord
          </CardTitle>
          <p className="text-xs text-slate-500">
            A system reference is generated automatically. Password setup instructions are sent after the account is created.
          </p>
        </CardHeader>
        <CardContent className="p-5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate(form);
            }}
            className="space-y-5"
          >
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Personal information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="First name *">
                  <Input required value={form.firstName} onChange={(e) => setField("firstName", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Middle name">
                  <Input value={form.middleName} onChange={(e) => setField("middleName", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Last name *">
                  <Input required value={form.lastName} onChange={(e) => setField("lastName", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Identification type *">
                  <select
                    value={form.identificationType}
                    onChange={(e) => setField("identificationType", e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
                  >
                    <option value="national_id">National ID</option>
                    <option value="passport">Passport</option>
                  </select>
                </Field>
                <Field label="ID / passport number *">
                  <Input required value={form.identificationNumber} onChange={(e) => setField("identificationNumber", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Gender">
                  <select
                    value={form.gender}
                    onChange={(e) => setField("gender", e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
                  >
                    <option value="">Not specified</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </Field>
                <Field label="Date of birth">
                  <Input type="date" value={form.dateOfBirth} onChange={(e) => setField("dateOfBirth", e.target.value)} className="h-9 text-xs" />
                </Field>
              </div>
            </section>

            <section className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Contact and location</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Email address *">
                  <Input type="email" required value={form.email} onChange={(e) => setField("email", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Phone number">
                  <Input value={form.phone} onChange={(e) => setField("phone", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Alternative phone">
                  <Input value={form.alternativePhone} onChange={(e) => setField("alternativePhone", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="County">
                  <Input value={form.county} onChange={(e) => setField("county", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Sub-county">
                  <Input value={form.subCounty} onChange={(e) => setField("subCounty", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Physical address">
                  <Input value={form.address} onChange={(e) => setField("address", e.target.value)} className="h-9 text-xs" />
                </Field>
              </div>
            </section>

            <section className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Business and account</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Business / property management name">
                  <Input value={form.companyName} onChange={(e) => setField("companyName", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="KRA PIN">
                  <Input value={form.kraPin} onChange={(e) => setField("kraPin", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Business registration number">
                  <Input value={form.businessRegistrationNumber} onChange={(e) => setField("businessRegistrationNumber", e.target.value)} className="h-9 text-xs" />
                </Field>
                <Field label="Account status">
                  <select
                    value={form.accountStatus}
                    onChange={(e) => setField("accountStatus", e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs"
                  >
                    <option value="pending_verification">Pending verification</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isVerified}
                  onChange={(e) => setField("isVerified", e.target.checked)}
                  className="accent-[#059669]"
                />
                Identity verified by Super Admin
              </label>
            </section>

            <div className="flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              <Button type="button" variant="outline" onClick={() => setLocation(adminHref("/users"))} className="text-xs cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending} className="bg-[#059669] hover:bg-[#047857] text-white text-xs cursor-pointer">
                {createMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                Create Landlord
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
