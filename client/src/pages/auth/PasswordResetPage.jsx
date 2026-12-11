import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { adminService } from "@/admin/services/adminService";
import { adminHref } from "@/admin/utils/msimamiziMode";
import { ArrowLeft, KeyRound, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";

export default function PasswordResetPage({ admin = false, bootstrap = false }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const isAdminInvitation = admin && !bootstrap && new URLSearchParams(window.location.search).get("invite") === "1";
  const [token, setToken] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLinkMissing, setIsLinkMissing] = useState(false);
  const [isVerifyingSetup, setIsVerifyingSetup] = useState(bootstrap);
  const [setupTokenError, setSetupTokenError] = useState("");

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    const resetToken = fragment.get("token") || "";
    const emailParam = (query.get("email") || "").trim();
    setToken(resetToken);
    setSetupEmail(emailParam);
    setIsLinkMissing(!resetToken || (bootstrap && !emailParam));
    if (resetToken) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }

    if (bootstrap && resetToken && emailParam) {
      setIsVerifyingSetup(true);
      setSetupTokenError("");
      adminService
        .adminVerifySetupToken({ email: emailParam, token: resetToken })
        .catch((error) => {
          setSetupTokenError(error.message || "This setup link is invalid, expired, or has already been completed.");
        })
        .finally(() => {
          setIsVerifyingSetup(false);
        });
    } else if (bootstrap) {
      setIsVerifyingSetup(false);
    }
  }, [bootstrap]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ variant: "destructive", title: "Passwords do not match", description: "Enter the same password in both fields." });
      return;
    }
    setIsSubmitting(true);
    try {
      if (admin && bootstrap) {
        const result = await adminService.adminCompleteSetup({
          email: setupEmail,
          token,
          name: fullName.trim(),
          phone: phone.trim(),
          password: newPassword,
          confirmPassword,
          bootstrapSecret
        });
        toast({
          title: "Super Admin initialized",
          description: result.message || "Initial Super Admin account created. Please sign in to Msimamizi."
        });
        setLocation(adminHref("/login"));
      } else if (admin) {
        const result = await adminService.adminResetPassword(token, newPassword);
        toast({
          title: result.emailSent ? "Password updated" : "Password updated; OTP delivery failed",
          description: result.message
        });
        const nextPath = result.email
          ? `/login?step=otp&email=${encodeURIComponent(result.email)}`
          : "/login";
        setLocation(adminHref(nextPath));
      } else {
        const result = await api.resetPassword(token, newPassword);
        toast({ title: "Password updated", description: result.message });
        setLocation("/login");
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: bootstrap ? "Super Admin setup failed" : "Password reset failed",
        description: error.message || "This link may have expired."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const signInPath = admin ? adminHref("/login") : "/login";
  const heading = bootstrap
    ? "Initialize Platform Super Admin"
    : isAdminInvitation
    ? "Set up your Msimamizi account"
    : admin ? "Reset Msimamizi password" : "Reset your password";

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
      <section className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl">
        <div className="h-1.5 bg-gradient-to-r from-[#0d2240] via-[#00a99d] to-[#00d4c8]" />
        <div className="p-7 sm:p-9">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-[#008f85]">
            {admin ? <ShieldCheck className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{heading}</h1>
          {isVerifyingSetup ? (
            <div className="mt-6 py-8 text-center space-y-2">
              <Loader2 className="h-6 w-6 animate-spin text-[#008f85] mx-auto" />
              <p className="text-sm text-slate-600">Verifying official bootstrap link...</p>
            </div>
          ) : isLinkMissing || setupTokenError ? (
            <div className="mt-4 space-y-4">
              {setupTokenError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{setupTokenError}</span>
                </div>
              )}
              <p className="text-sm leading-6 text-slate-600">
                {bootstrap
                  ? "This initial setup link is missing, invalid, or bootstrap has already been completed."
                  : "This reset link is missing or invalid. Request a new link from the sign-in page."}
              </p>
              <Button variant="outline" onClick={() => setLocation(signInPath)} className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" /> Return to sign in
              </Button>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {bootstrap
                  ? `Verified official email: ${setupEmail}. Confirm your platform bootstrap secret and set a strong Super Admin password.`
                  : isAdminInvitation
                  ? "Choose your Msimamizi password. Your first sign-in will be verified by email OTP."
                  : "Choose a new password. It must include uppercase and lowercase letters, a number, and a special character."}
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {bootstrap && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="setup-admin-name">Full name</Label>
                      <Input
                        id="setup-admin-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="Platform Super Administrator"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="setup-admin-phone">Phone number (optional, for OTP)</Label>
                      <Input
                        id="setup-admin-phone"
                        type="tel"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="+2547..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="setup-bootstrap-secret">Confirm bootstrap authorization secret</Label>
                      <Input
                        id="setup-bootstrap-secret"
                        type="password"
                        autoComplete="off"
                        required
                        value={bootstrapSecret}
                        onChange={(event) => setBootstrapSecret(event.target.value)}
                        placeholder="Enter deployment bootstrap secret"
                      />
                    </div>
                  </>
                )}
                <div className="space-y-2">
                  <Label htmlFor="reset-new-password">{bootstrap ? "Password" : "New password"}</Label>
                  <Input
                    id="reset-new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reset-confirm-password">{bootstrap ? "Confirm password" : "Confirm new password"}</Label>
                  <Input
                    id="reset-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </div>
                <Button type="submit" disabled={isSubmitting} className="w-full bg-[#0d2240] hover:bg-[#132d4a]">
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {bootstrap ? "Create Super Admin account" : "Set new password"}
                </Button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
