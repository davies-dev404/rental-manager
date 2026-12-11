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

export default function PasswordResetPage({ admin = false }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const isAdminInvitation = admin && new URLSearchParams(window.location.search).get("invite") === "1";
  const [token, setToken] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLinkMissing, setIsLinkMissing] = useState(false);
  const [isVerifyingLink, setIsVerifyingLink] = useState(admin && !isAdminInvitation);
  const [isFirstSetup, setIsFirstSetup] = useState(false);
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const resetToken = fragment.get("token") || "";
    setToken(resetToken);
    setIsLinkMissing(!resetToken);
    if (resetToken) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }

    if (admin && !isAdminInvitation && resetToken) {
      setIsVerifyingLink(true);
      setLinkError("");
      adminService.adminVerifyAccessToken(resetToken)
        .then((result) => {
          if (!result.valid) throw new Error(result.message || "This link is invalid or expired.");
          setSetupEmail(result.email || "");
          setIsFirstSetup(Boolean(result.firstSetup));
        })
        .catch((error) => {
          setLinkError(error.message || "This link is expired or has already been used.");
          setIsLinkMissing(true);
        })
        .finally(() => setIsVerifyingLink(false));
    } else {
      setIsVerifyingLink(false);
    }
  }, [admin, isAdminInvitation]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ variant: "destructive", title: "Passwords do not match", description: "Enter the same password in both fields." });
      return;
    }
    setIsSubmitting(true);
    try {
      if (admin) {
        await adminService.adminResetPassword(token, newPassword, confirmPassword);
        window.sessionStorage.setItem("msimamizi_password_set_notice", "1");
        setLocation(adminHref("/login"));
      } else {
        const result = await api.resetPassword(token, newPassword);
        toast({ title: "Password updated", description: result.message });
        setLocation("/login");
      }
    } catch (error) {
      const message = error.message || "This link may have expired.";
      if (admin && /expired|already been used|invalid/i.test(message)) {
        setLinkError("This link is expired or has already been used. Request a new link to continue.");
        setIsLinkMissing(true);
      }
      toast({
        variant: "destructive",
        title: "Password reset failed",
        description: message
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const signInPath = admin ? adminHref("/login") : "/login";
  const requestLinkPath = admin ? adminHref("/login?recover=1") : "/login";
  const heading = admin
    ? isFirstSetup ? "Set your Msimamizi password" : isAdminInvitation ? "Set up your Msimamizi account" : "Reset your password"
    : "Reset your password";

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
      <section className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl">
        <div className="h-1.5 bg-gradient-to-r from-[#0d2240] via-[#00a99d] to-[#00d4c8]" />
        <div className="p-7 sm:p-9">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-[#008f85]">
            {admin ? <ShieldCheck className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{heading}</h1>
          {isVerifyingLink ? (
            <div className="mt-6 space-y-2 py-8 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#008f85]" />
              <p className="text-sm text-slate-600">Verifying your password link...</p>
            </div>
          ) : isLinkMissing ? (
            <div className="mt-4 space-y-4">
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{linkError || "This link is expired or has already been used. Request a new link to continue."}</span>
              </div>
              {admin ? (
                <Button onClick={() => setLocation(requestLinkPath)} className="w-full bg-[#0d2240] hover:bg-[#132d4a]">
                  Request a new link
                </Button>
              ) : (
                <Button variant="outline" onClick={() => setLocation(signInPath)} className="w-full">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Return to sign in
                </Button>
              )}
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {admin
                  ? isFirstSetup
                    ? `Verified owner email: ${setupEmail}. Choose a password of at least 12 characters with uppercase and lowercase letters, a number, and a symbol.`
                    : isAdminInvitation
                    ? "Choose a Msimamizi password of at least 12 characters with uppercase and lowercase letters, a number, and a symbol."
                    : "Choose a new password of at least 12 characters with uppercase and lowercase letters, a number, and a symbol."
                  : "Choose a new password. It must include uppercase and lowercase letters, a number, and a special character."}
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-new-password">{admin && isFirstSetup ? "Password" : "New password"}</Label>
                  <Input
                    id="reset-new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={admin ? 12 : 8}
                    maxLength={128}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reset-confirm-password">{admin && isFirstSetup ? "Confirm password" : "Confirm new password"}</Label>
                  <Input
                    id="reset-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={admin ? 12 : 8}
                    maxLength={128}
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </div>
                <Button type="submit" disabled={isSubmitting} className="w-full bg-[#0d2240] hover:bg-[#132d4a]">
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {admin && isFirstSetup ? "Set password" : "Set new password"}
                </Button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
