import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { adminService } from "@/admin/services/adminService";
import { adminHref } from "@/admin/utils/msimamiziMode";
import { ArrowLeft, KeyRound, Loader2, ShieldCheck } from "lucide-react";

export default function PasswordResetPage({ admin = false }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLinkMissing, setIsLinkMissing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const resetToken = fragment.get("token") || "";
    setToken(resetToken);
    setIsLinkMissing(!resetToken);
    if (resetToken) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ variant: "destructive", title: "Passwords do not match", description: "Enter the same password in both fields." });
      return;
    }
    setIsSubmitting(true);
    try {
      if (admin) {
        const result = await adminService.adminResetPassword(token, newPassword);
        setToken("");
        setIsComplete(true);
        toast({
          title: result.emailSent ? "Password updated" : "Password updated; OTP delivery failed",
          description: result.message
        });
        if (result.email) {
          setLocation(adminHref(`/login?step=otp&email=${encodeURIComponent(result.email)}`));
        }
      } else {
        const result = await api.resetPassword(token, newPassword);
        setToken("");
        setIsComplete(true);
        toast({ title: "Password updated", description: result.message });
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Password reset failed", description: error.message || "This link may have expired." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const signInPath = admin ? adminHref("/login") : "/login";
  const heading = admin ? "Reset Msimamizi password" : "Reset your password";

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
      <section className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl">
        <div className="h-1.5 bg-gradient-to-r from-[#0d2240] via-[#00a99d] to-[#00d4c8]" />
        <div className="p-7 sm:p-9">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-[#008f85]">
            {admin ? <ShieldCheck className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{heading}</h1>
          {isComplete ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm leading-6 text-slate-600">
                {admin
                  ? "Your password was updated. Complete OTP verification to enter Msimamizi."
                  : "Your password was updated. You can now sign in with the new password."}
              </p>
              <Button onClick={() => setLocation(signInPath)} className="w-full bg-[#0d2240] hover:bg-[#132d4a]">
                Continue to sign in
              </Button>
            </div>
          ) : isLinkMissing ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm leading-6 text-slate-600">
                This reset link is missing or invalid. Request a new link from the sign-in page.
              </p>
              <Button variant="outline" onClick={() => setLocation(signInPath)} className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" /> Return to sign in
              </Button>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Choose a new password. It must include uppercase and lowercase letters, a number, and a special character.
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-new-password">New password</Label>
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
                  <Label htmlFor="reset-confirm-password">Confirm new password</Label>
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
                  Set new password
                </Button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
