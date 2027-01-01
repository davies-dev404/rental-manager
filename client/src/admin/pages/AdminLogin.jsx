import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { adminService } from "../services/adminService";
import { adminHref } from "../utils/msimamiziMode";
import { useToast } from "@/hooks/use-toast";
import DwelloLogo from "@/components/DwelloLogo";
import CloudflareTurnstile from "@/components/auth/CloudflareTurnstile";
import OtpDigitInput from "@/components/auth/OtpDigitInput";
import { maskEmail } from "@/lib/maskEmail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Eye, EyeOff, ShieldCheck, RefreshCw } from "lucide-react";

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const { user, completeSessionLogin, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isOtpStep, setIsOtpStep] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("step") === "otp";
  });
  const [otpEmail, setOtpEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("email") || "";
  });
  const [otpCode, setOtpCode] = useState("");
  const [missingPhoneNotice, setMissingPhoneNotice] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("recover") === "1";
  });
  const [forgotEmail, setForgotEmail] = useState("");
  const [isRequestingReset, setIsRequestingReset] = useState(false);
  const accessRequestInFlightRef = useRef(false);
  const [accessCaptchaKey, setAccessCaptchaKey] = useState(0);
  const [setupComplete, setSetupComplete] = useState(null);
  const [accessLinkNotice, setAccessLinkNotice] = useState("");
  const [sessionNotice, setSessionNotice] = useState("");

  useEffect(() => {
    let active = true;
    const loadSetupStatus = async () => {
      try {
        const result = await adminService.getAccessSetupStatus();
        if (active) setSetupComplete(Boolean(result.initialized));
      } catch {
        if (active) setSetupComplete(null);
      }
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") loadSetupStatus();
    };

    loadSetupStatus();
    const interval = window.setInterval(loadSetupStatus, 60_000);
    window.addEventListener("focus", loadSetupStatus);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", loadSetupStatus);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const notice = sessionStorage.getItem("msimamizi_auth_notice");
      if (notice) {
        setSessionNotice(notice);
        sessionStorage.removeItem("msimamizi_auth_notice");
      }
      if (sessionStorage.getItem("msimamizi_password_set_notice")) {
        sessionStorage.removeItem("msimamizi_password_set_notice");
        toast({ title: "Password set", description: "Please sign in." });
      }
    }
  }, [toast]);

  useEffect(() => {
    if (
      user &&
      !authLoading &&
      (user.isSuperAdmin || ["superadmin", "SUPER_ADMIN"].includes(user.role))
    ) {
      setLocation(adminHref("/"));
    }
  }, [user, authLoading, setLocation]);

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await adminService.adminLogin(email.trim(), password, turnstileToken);
      if (res.requiresOTP) {
        setOtpEmail(res.email || email.trim());
        setMissingPhoneNotice(Boolean(res.missingPhone));
        setIsOtpStep(true);
        toast({
          title: "Verification Code Sent",
          description: "Enter the 6-digit OTP sent to your administrator email/phone."
        });
      } else if (res.token) {
        completeSessionLogin(res);
        setLocation(adminHref("/"));
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Authentication Failed",
        description: err.message || "Invalid administrator credentials."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setIsVerifyingOtp(true);
    try {
      const session = await adminService.adminVerifyOtp(otpEmail, otpCode.trim());
      completeSessionLogin(session);
      toast({
        title: "Welcome to Msimamizi",
        description: "Administrator session authenticated."
      });
      setLocation(adminHref("/"));
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Verification Failed",
        description: err.message || "Invalid or expired OTP."
      });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      await adminService.adminResendOtp(otpEmail);
      toast({ title: "New OTP Dispatched", description: "Check your administrator email or phone." });
    } catch (err) {
      toast({ variant: "destructive", title: "Resend Failed", description: err.message });
    } finally {
      setIsResending(false);
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    if (accessRequestInFlightRef.current) return;
    accessRequestInFlightRef.current = true;
    setIsRequestingReset(true);
    setAccessLinkNotice("");
    try {
      const result = await adminService.adminInitiateAccess({
        email: forgotEmail.trim(),
        turnstileToken
      });
      const message = result.message || "If that email is authorized, a link has been sent.";
      setAccessLinkNotice(message);
      toast({ title: "Check your administrator email", description: message });
    } catch (err) {
      toast({ variant: "destructive", title: "Request failed", description: err.message || "Unable to process your request." });
    } finally {
      setIsRequestingReset(false);
      accessRequestInFlightRef.current = false;
      setTurnstileToken("");
      setAccessCaptchaKey((key) => key + 1);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white flex p-3 sm:p-4 font-sans antialiased">
      {/* Left Msimamizi visual panel with logo & highlights */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%] rounded-2xl overflow-hidden relative bg-linear-to-br from-[#081C24] via-[#0B2228] to-[#0F4C5C] p-10 flex-col justify-between text-white">
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#00a99d]/15 blur-2xl" />
        <div className="absolute -left-20 bottom-10 w-64 h-64 rounded-full bg-emerald-400/10 blur-2xl" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
            backgroundSize: "24px 24px"
          }}
        />

        <div className="relative z-10 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00a99d]/20 border border-[#00a99d]/40 w-fit text-[11px] font-semibold tracking-wide text-[#5eead4]">
          <ShieldCheck className="w-3.5 h-3.5" />
          Role-Based Administration
        </div>

        {/* Centered Logo Card */}
        <div className="relative z-10 flex flex-col items-center justify-center my-8">
          <div className="p-6 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-2xl">
            <img
              src="/logo.png"
              alt="MakaziFlow Logo"
              className="h-20 w-auto object-contain drop-shadow-md"
            />
          </div>
          <span className="mt-4 text-xs font-bold uppercase tracking-[0.22em] text-[#5eead4]">
            MSIMAMIZI
          </span>
        </div>

        <div className="relative z-10 space-y-2.5">
          <h2 className="text-3xl font-bold tracking-tight leading-tight">
            Msimamizi Portal
          </h2>
          <p className="text-sm text-slate-200/90 max-w-md leading-relaxed">
            Manage landlords, properties, subscriptions, payments, support tickets, and team permissions in one secure workspace.
          </p>
        </div>
      </div>

      {/* Right clean form column */}
      <div className="flex-1 flex flex-col justify-between px-4 sm:px-10 lg:px-16 py-6">
        <div />

        <div className="w-full max-w-sm mx-auto space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <DwelloLogo className="justify-center" />
          </div>

          {sessionNotice && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
              {sessionNotice}
            </div>
          )}

          {!isOtpStep && showForgotPassword ? (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-slate-900">
                  {setupComplete === false ? "Initial platform setup" : "Reset your password"}
                </h1>
                <p className="text-xs leading-5 text-slate-500">
                  Enter your administrator email and we&apos;ll send you a secure password link.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="msimamizi-reset-email" className="text-xs font-semibold text-slate-700">
                  Email address <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="msimamizi-reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={forgotEmail}
                  onChange={(event) => setForgotEmail(event.target.value)}
                  placeholder="name@company.com"
                  className="h-10 text-sm border-slate-300 focus-visible:ring-[#00a99d]"
                />
              </div>

              <CloudflareTurnstile key={`admin-access-turnstile-${accessCaptchaKey}`} onVerify={setTurnstileToken} onExpire={() => setTurnstileToken("")} />

              {accessLinkNotice && (
                <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {accessLinkNotice}
                </p>
              )}

              <Button
                type="submit"
                disabled={isRequestingReset || !turnstileToken}
                className="w-full h-10 bg-[#00a99d] hover:bg-[#008f85] text-white font-semibold text-sm rounded-lg cursor-pointer"
              >
                {isRequestingReset && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Send verification link
              </Button>
              <button
                type="button"
                onClick={() => {
                  setShowForgotPassword(false);
                  setAccessLinkNotice("");
                  setLocation(adminHref("/login"));
                }}
                className="w-full text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Return to sign in
              </button>
            </form>
          ) : !isOtpStep ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
                <p className="text-xs text-slate-500">
                  Sign in to your Msimamizi administrator account.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="msimamizi-email" className="text-xs font-semibold text-slate-700">
                  Email address <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="msimamizi-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="h-10 text-sm border-slate-300 focus-visible:ring-[#00a99d]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="msimamizi-password" className="text-xs font-semibold text-slate-700">
                  Password <span className="text-rose-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="msimamizi-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-10 text-sm pr-10 border-slate-300 focus-visible:ring-[#00a99d]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex justify-end pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email.trim());
                      setTurnstileToken("");
                      setShowForgotPassword(true);
                      setAccessLinkNotice("");
                    }}
                    className="text-xs font-medium text-[#008f85] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              <CloudflareTurnstile onVerify={setTurnstileToken} onExpire={() => setTurnstileToken("")} />

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 bg-[#00a99d] hover:bg-[#008f85] text-white font-semibold text-sm rounded-lg cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Sign in
              </Button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-5">
              <div className="space-y-2.5">
                <div className="w-full inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F7F5] text-[#007a71] text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Two-step verification
                </div>
                <h1 className="text-2xl font-bold text-slate-900">Enter your code</h1>
                <p className="text-xs leading-relaxed text-slate-500">
                  We have sent a 6-digit one-time code to{" "}
                  <strong className="text-slate-700">{maskEmail(otpEmail)}</strong>.
                </p>
              </div>

              <div className="py-1">
                <OtpDigitInput
                  value={otpCode}
                  onChange={setOtpCode}
                  length={6}
                  disabled={isVerifyingOtp}
                  autoFocus
                />
              </div>

              {missingPhoneNotice && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                  <strong>No phone number set:</strong> OTPs are currently only sent via email. After signing in, add your phone number in the portal banner to receive SMS OTPs too.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsOtpStep(false);
                    setOtpCode("");
                    setLocation(adminHref("/login"));
                  }}
                  className="h-10 rounded-lg border-slate-300 text-slate-700 text-sm cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isVerifyingOtp || otpCode.replace(/\D/g, "").length < 6}
                  className="h-10 bg-[#00a99d] hover:bg-[#008f85] text-white font-semibold text-sm rounded-lg cursor-pointer"
                >
                  {isVerifyingOtp && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Verify
                </Button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  disabled={isResending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#008f85] hover:underline cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isResending ? "animate-spin" : ""}`} />
                  Resend code
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-[11px] text-slate-400 text-center">
          © {new Date().getFullYear()} MakaziFlow. All rights reserved.
        </p>
      </div>
    </div>
  );
}
