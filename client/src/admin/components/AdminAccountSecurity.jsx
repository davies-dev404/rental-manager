import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { adminService } from "../services/adminService";
import { KeyRound, Loader2, MailCheck, ShieldCheck, UserPlus } from "lucide-react";

export default function AdminAccountSecurity() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailVerificationPending, setEmailVerificationPending] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteCurrentPassword, setInviteCurrentPassword] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);

  if (!user?.isSuperAdmin && !["superadmin", "SUPER_ADMIN"].includes(user?.role)) return null;

  const requestEmailChange = async (event) => {
    event.preventDefault();
    setEmailBusy(true);
    try {
      const result = await adminService.requestAdminEmailChange(newEmail.trim(), emailPassword);
      setEmailVerificationPending(true);
      toast({ title: "Verification email sent", description: result.message });
    } catch (error) {
      toast({ variant: "destructive", title: "Email change failed", description: error.message || "Unable to send the verification code." });
    } finally {
      setEmailBusy(false);
    }
  };

  const verifyEmailChange = async (event) => {
    event.preventDefault();
    setEmailBusy(true);
    try {
      const result = await adminService.verifyAdminEmailChange(emailOtp.trim());
      toast({ title: "Administrator email updated", description: result.message });
      await logout();
    } catch (error) {
      toast({ variant: "destructive", title: "Verification failed", description: error.message || "The code may have expired." });
    } finally {
      setEmailBusy(false);
    }
  };

  const updatePassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ variant: "destructive", title: "Passwords do not match", description: "Confirm the new password exactly." });
      return;
    }
    setPasswordBusy(true);
    try {
      const result = await adminService.changeAdminPassword(currentPassword, newPassword);
      toast({ title: "Password updated", description: result.message });
      await logout();
    } catch (error) {
      toast({ variant: "destructive", title: "Password change failed", description: error.message || "Unable to update the password." });
    } finally {
      setPasswordBusy(false);
    }
  };

  const inviteAdmin = async (event) => {
    event.preventDefault();
    setInviteBusy(true);
    try {
      const result = await adminService.inviteAdminAccount(inviteName.trim(), inviteEmail.trim(), inviteCurrentPassword);
      toast({ title: "Setup invitation sent", description: result.message });
      setInviteName("");
      setInviteEmail("");
      setInviteCurrentPassword("");
    } catch (error) {
      toast({ variant: "destructive", title: "Invitation failed", description: error.message || "Unable to create the administrator invitation." });
    } finally {
      setInviteBusy(false);
    }
  };

  return (
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-bold">
          <ShieldCheck className="h-4 w-4 text-[#00a99d]" /> Msimamizi Account Security
        </CardTitle>
        <CardDescription className="text-xs">
          Update your administrator email and password. Email changes require verification at the new address.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <MailCheck className="h-4 w-4 text-[#00a99d]" /> Administrator email
          </div>
          <p className="text-xs text-slate-500">Current email: <strong>{user.email}</strong></p>
          {emailVerificationPending ? (
            <form onSubmit={verifyEmailChange} className="space-y-3">
              <p className="text-xs text-slate-500">Enter the 6-digit code sent to <strong>{newEmail}</strong>.</p>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email-otp">Verification code</Label>
                <Input
                  id="admin-email-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={emailOtp}
                  onChange={(event) => setEmailOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="max-w-40 font-mono tracking-widest"
                />
              </div>
              <Button type="submit" size="sm" disabled={emailBusy || emailOtp.length !== 6} className="bg-[#0d2240] hover:bg-[#132d4a]">
                {emailBusy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                Verify new email
              </Button>
            </form>
          ) : (
            <form onSubmit={requestEmailChange} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="admin-new-email">New administrator email</Label>
                <Input
                  id="admin-new-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  placeholder="name@makaziflow.co.ke"
                />
                <p className="text-[11px] text-slate-500">Must end with @makaziflow.co.ke.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email-current-password">Confirm current password</Label>
                <Input
                  id="admin-email-current-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={emailPassword}
                  onChange={(event) => setEmailPassword(event.target.value)}
                />
              </div>
              <Button type="submit" size="sm" disabled={emailBusy} className="bg-[#0d2240] hover:bg-[#132d4a]">
                {emailBusy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                Send verification code
              </Button>
            </form>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <KeyRound className="h-4 w-4 text-[#00a99d]" /> Change password
          </div>
          <form onSubmit={updatePassword} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-current-password">Current password</Label>
              <Input
                id="admin-current-password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-new-password">New password</Label>
              <Input
                id="admin-new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
              <p className="text-[11px] text-slate-500">Use uppercase and lowercase letters, a number, and a special character.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-confirm-password">Confirm new password</Label>
              <Input
                id="admin-confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>
            <Button type="submit" size="sm" disabled={passwordBusy} className="bg-[#0d2240] hover:bg-[#132d4a]">
              {passwordBusy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
              Update password
            </Button>
          </form>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800 lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <UserPlus className="h-4 w-4 text-[#00a99d]" /> Create a Msimamizi administrator
          </div>
          <p className="text-xs text-slate-500">
            Send a one-time setup link to a new <strong>@makaziflow.co.ke</strong> address. The recipient sets their own password and verifies their first sign-in by email OTP.
          </p>
          <form onSubmit={inviteAdmin} className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="invite-admin-name">Administrator name</Label>
              <Input
                id="invite-admin-name"
                autoComplete="name"
                minLength={2}
                maxLength={120}
                required
                value={inviteName}
                onChange={(event) => setInviteName(event.target.value)}
                placeholder="Full name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-admin-email">MakaziFlow email</Label>
              <Input
                id="invite-admin-email"
                type="email"
                autoComplete="email"
                required
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="name@makaziflow.co.ke"
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="invite-admin-current-password">Confirm your current password</Label>
              <Input
                id="invite-admin-current-password"
                type="password"
                autoComplete="current-password"
                required
                value={inviteCurrentPassword}
                onChange={(event) => setInviteCurrentPassword(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" size="sm" disabled={inviteBusy} className="bg-[#0d2240] hover:bg-[#132d4a]">
                {inviteBusy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                Send setup invitation
              </Button>
            </div>
          </form>
        </section>
      </CardContent>
    </Card>
  );
}
