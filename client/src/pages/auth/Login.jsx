import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Loader2, Eye, EyeOff, ShieldCheck, ArrowLeft, RefreshCw, KeyRound, CheckCircle2, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import CloudflareTurnstile from "@/components/auth/CloudflareTurnstile";
import SEO from "@/components/SEO";
import MaintenanceBanner from "@/components/MaintenanceBanner";
import { getFlagUrl } from "@/components/public/CountryPhoneInput";
import { BUSINESS_CONTACT } from "@/config/business";
import { maskEmail } from "@/lib/maskEmail";

const SIGNUP_COUNTRIES = [
  { dial: "+254", code: "KE", name: "Kenya" },
  { dial: "+255", code: "TZ", name: "Tanzania" },
  { dial: "+256", code: "UG", name: "Uganda" },
  { dial: "+250", code: "RW", name: "Rwanda" },
  { dial: "+1", code: "US", name: "United States" },
  { dial: "+44", code: "GB", name: "United Kingdom" }
];

export default function LoginPage() {
  const [location, setLocation] = useLocation();
  const { user, login, verifyLoginOtp, resendLoginOtp, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  // Mode: 'login' | 'register'
  const [isSignup, setIsSignup] = useState(() => {
    if (typeof window !== "undefined") {
      const search = window.location.search || "";
      return search.includes("mode=signup") || search.includes("mode=register") || window.location.pathname === "/signup" || window.location.pathname === "/register";
    }
    return false;
  });

  // Selected plan from pricing cards
  const [selectedPlanInfo, setSelectedPlanInfo] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const plan = params.get("plan");
      const cycle = params.get("cycle");
      if (plan) {
        localStorage.setItem("makaziflow_selected_plan", plan);
        if (cycle) localStorage.setItem("makaziflow_selected_cycle", cycle);
        return { plan, cycle: cycle || "monthly" };
      }
    }
    return null;
  });

  // Listen to route and URL param changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      const search = window.location.search || "";
      const params = new URLSearchParams(search);
      const plan = params.get("plan");
      const cycle = params.get("cycle");
      if (plan) {
        localStorage.setItem("makaziflow_selected_plan", plan);
        if (cycle) localStorage.setItem("makaziflow_selected_cycle", cycle);
        setSelectedPlanInfo({ plan, cycle: cycle || "monthly" });
      }

      if (search.includes("mode=signup") || search.includes("mode=register") || location === "/signup" || location === "/register") {
        setIsSignup(true);
      } else if (search.includes("mode=login")) {
        setIsSignup(false);
      }
    }
  }, [location]);

  // Redirect to dashboard if user is already authenticated
  useEffect(() => {
    if (user && !authLoading) {
      setLocation("/dashboard");
    }
  }, [user, authLoading, setLocation]);

  // Role: 'admin' (Landlord / Manager) | 'tenant' (Tenant)
  const [role, setRole] = useState("admin");

  // Sign in state
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [sessionNotice, setSessionNotice] = useState(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("makaziflow_auth_notice") || "";
      if (msg) sessionStorage.removeItem("makaziflow_auth_notice");
      return msg;
    }
    return "";
  });

  // OTP Verification state
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpName, setOtpName] = useState("");
  const [isOtpVerifying, setIsOtpVerifying] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(180);
  const [fallbackOtp, setFallbackOtp] = useState("");
  const otpInputRef = useRef(null);

  // Sign up state
  const [signupUsername, setSignupUsername] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupCountryCode, setSignupCountryCode] = useState("+254");
  const [signupPassword, setSignupPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Password reset link request state
  const [showForgotDialog, setShowForgotDialog] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotLinkSent, setForgotLinkSent] = useState(false);

  // Countdown timer for OTP
  useEffect(() => {
    let timer;
    if (isOtpStep && otpCountdown > 0) {
      timer = setInterval(() => {
        setOtpCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isOtpStep, otpCountdown]);

  // Focus OTP input when step opens
  useEffect(() => {
    if (isOtpStep && otpInputRef.current) {
      setTimeout(() => otpInputRef.current?.focus(), 150);
    }
  }, [isOtpStep]);

  // Handle Login Credentials Submit
  const handleSignIn = async (e) => {
    if (e) e.preventDefault();
    if (!usernameOrEmail.trim() || !password) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please enter your username/email and password."
      });
      return;
    }

    setIsLoading(true);
    try {
      // Step 1: Validate credentials with backend
      const res = await login(usernameOrEmail.trim(), password, turnstileToken);

      if (res && res.requiresOTP) {
        // Backend generated an OTP and sent email
        setOtpEmail(res.email || usernameOrEmail.trim());
        setOtpName(res.name || "");
        setIsOtpStep(true);
        setOtpCountdown(180);
        setOtpCode("");

        if (res.fallbackOtp) {
          setFallbackOtp(res.fallbackOtp);
          setOtpCode(res.fallbackOtp);
        } else {
          setFallbackOtp("");
        }

        if (res.emailSent === false) {
          toast({
            variant: "destructive",
            title: "Email Dispatch Issue ⚠️",
            description: res.fallbackOtp
              ? `Email delivery delayed. Your code is: ${res.fallbackOtp}`
              : `Login code generated, but email sending failed: ${res.emailError || "Please check email configuration"}`
          });
        } else {
          toast({
            title: "Verification Code Sent ✉️",
            description: `A 6-digit verification code has been sent to ${res.email || usernameOrEmail.trim()}`
          });
        }
        return;
      }

      // If token is directly returned
      if (res && res.token) {
        toast({
          title: "Welcome Back",
          description: `Logged in as ${res.name || usernameOrEmail}`
        });
        setLocation("/dashboard");
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Sign In Failed",
        description: err.message || "Invalid email or password."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const [isRegistrationOtp, setIsRegistrationOtp] = useState(false);

  // Handle OTP Verification Submit
  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    const cleanOtp = otpCode.replace(/\D/g, "");

    if (cleanOtp.length !== 6) {
      toast({
        variant: "destructive",
        title: "Incomplete Code",
        description: "Please enter the full 6-digit verification code."
      });
      return;
    }

    setIsOtpVerifying(true);
    try {
      if (isRegistrationOtp) {
        // Registration verification: verify email code
        await api.verifyEmail(otpEmail, cleanOtp);

        // Clear session auth state so user starts fresh on login screen
        localStorage.removeItem("rental_user");

        // Reset to Login View
        setIsOtpStep(false);
        setIsSignup(false);
        setIsRegistrationOtp(false);
        setUsernameOrEmail(otpEmail);
        setPassword("");
        setOtpCode("");

        toast({
          title: "Account Verified Successfully!",
          description: "Your email has been verified. Please sign in with your password to continue to your workspace."
        });
      } else {
        // Standard login 2FA verification
        const res = await verifyLoginOtp(otpEmail, cleanOtp);
        toast({
          title: "Welcome Back! 👋",
          description: `Logged in as ${res?.name || "User"}`
        });
        setLocation("/dashboard");
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Verification Failed",
        description: err.message || "Invalid or expired verification code. Please check and try again."
      });
    } finally {
      setIsOtpVerifying(false);
    }
  };

  // Handle Resend OTP
  const handleResendOtp = async () => {
    if (isResendingOtp || otpCountdown > 150) return;
    setIsResendingOtp(true);
    try {
      const res = await resendLoginOtp(otpEmail);
      setOtpCountdown(180);
      if (res && res.fallbackOtp) {
        setFallbackOtp(res.fallbackOtp);
        setOtpCode(res.fallbackOtp);
      }
      if (res && res.emailSent === false) {
        toast({
          variant: "destructive",
          title: "Resend Notice ⚠️",
          description: res.fallbackOtp
            ? `Email delivery delayed. Your code is: ${res.fallbackOtp}`
            : `Email sending failed: ${res.emailError || "Check email configuration"}`
        });
      } else {
        toast({
          title: "Code Resent ✉️",
          description: `A new 6-digit verification code was sent to ${otpEmail}.`
        });
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Resend Failed",
        description: err.message || "Could not resend verification code. Please try again."
      });
    } finally {
      setIsResendingOtp(false);
    }
  };

  // Format mm:ss
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // Handle Register
  const handleSignUp = async (e) => {
    if (e) e.preventDefault();
    if (!signupUsername.trim() || !signupEmail.trim() || !signupPassword) {
      toast({
        variant: "destructive",
        title: "Required Fields",
        description: "Please fill in username, email, and password."
      });
      return;
    }

    if (signupPassword.length < 8) {
      toast({
        variant: "destructive",
        title: "Weak Password",
        description: "Password must be at least 8 characters long."
      });
      return;
    }

    if (!agreedToTerms) {
      toast({
        variant: "destructive",
        title: "Terms & Privacy Agreement",
        description: "Please agree to the Terms and Conditions and Privacy Policy."
      });
      return;
    }

    setIsLoading(true);
    try {
      const fullPhone = signupPhone ? `${signupCountryCode}${signupPhone.replace(/^0+/, "")}` : "";
      const regRes = await api.registerUser({
        name: signupUsername,
        email: signupEmail,
        password: signupPassword,
        phone: fullPhone,
        role: "admin"
      });

      // If backend requires verification
      if (regRes?.requiresVerification) {
        setOtpEmail(signupEmail);
        setOtpName(signupUsername);
        setIsSignup(false);
        setIsRegistrationOtp(true);
        setIsOtpStep(true);
        setOtpCountdown(180);
        if (regRes.fallbackOtp) {
          setFallbackOtp(regRes.fallbackOtp);
          setOtpCode(regRes.fallbackOtp);
        } else {
          setFallbackOtp("");
          setOtpCode("");
        }
        toast({
          variant: regRes.emailSent === false ? "destructive" : "default",
          title: regRes.emailSent === false ? "Account Created (Email Delayed)" : "Account Created!",
          description: regRes.fallbackOtp
            ? `Email delivery delayed. Your verification code is: ${regRes.fallbackOtp}`
            : "Please enter the verification code sent to your email to verify your account."
        });
        return;
      }

      // Return newly created user to login screen so they can authenticate and enter onboarding
      setIsSignup(false);
      setIsOtpStep(false);
      setUsernameOrEmail(signupEmail);
      setPassword("");

      toast({
        title: "Account Created Successfully! 🎉",
        description: "Please sign in with your credentials to set up your workspace and choose your subscription or demo mode."
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Registration Failed",
        description: err.message || "Could not complete registration."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetForgotState = () => {
    setForgotEmail("");
    setIsForgotLoading(false);
    setForgotLinkSent(false);
  };

  const handleForgotSubmit = async (e) => {
    if (e) e.preventDefault();
    const cleanEmail = forgotEmail.trim();
    if (!cleanEmail) {
      toast({
        variant: "destructive",
        title: "Email Required",
        description: "Please provide your account email address."
      });
      return;
    }

    setIsForgotLoading(true);
    try {
      const res = await api.forgotPassword(cleanEmail);
      setForgotLinkSent(true);
      toast({
        title: "Check your email",
        description: res?.message || "If an account exists for that address, a password reset link has been sent."
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Request Failed",
        description: err.message || "Could not process password reset request."
      });
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-white font-sans select-none">
      <MaintenanceBanner variant="public" />
      <div className="flex-1 w-full flex items-center justify-center px-4 py-8">
      <SEO 
        title={isSignup ? "Create Your Account - Start Managing Properties" : "Sign In to MakaziFlow"}
        canonicalPath="/login"
        description="Access your MakaziFlow account to track rental collections, send M-Pesa receipts, manage leases, and monitor property performance."
      />
      
      {/* ────────────────── 1. OTP VERIFICATION VIEW ────────────────── */}
      {isOtpStep ? (
        <div className="w-full max-w-sm flex flex-col items-center animate-in fade-in duration-200">
          
          {/* Brand Logo Header */}
          <div className="flex flex-col items-center justify-center mb-5">
            <img src="/logo.png" alt="MakaziFlow" className="h-20 w-auto object-contain" />
          </div>

          {/* Security Badge Icon */}
          <div className="w-12 h-12 rounded-full bg-blue-50 text-[#2f55d4] flex items-center justify-center mb-3 shadow-xs">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <h2 className="text-lg font-bold text-slate-900 mb-1.5">
            Verify it&apos;s you
          </h2>
          <p className="text-xs text-slate-500 text-center mb-1 max-w-xs leading-relaxed">
            For your security we sent a 6-digit login code to
          </p>
          <p className="text-sm font-bold text-slate-900 mb-6 break-all text-center">
            {maskEmail(otpEmail)}
          </p>

          {/* OTP Form */}
          <form onSubmit={handleVerifyOtp} className="w-full space-y-4">
            {fallbackOtp && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-lg text-amber-900 dark:text-amber-200 text-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-[11px] uppercase tracking-wide text-amber-800 dark:text-amber-300 flex items-center gap-1">
                    <span>🔑 Verification Code:</span>
                    <span className="font-mono text-sm tracking-widest font-bold bg-amber-200/80 dark:bg-amber-800/80 px-2 py-0.5 rounded text-amber-950 dark:text-amber-100">
                      {fallbackOtp}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpCode(fallbackOtp)}
                    className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Auto-Fill
                  </button>
                </div>
                <p className="text-[10px] text-amber-700 dark:text-amber-300/80 leading-tight">
                  Backup verification code provided in case email delivery is delayed.
                </p>
              </div>
            )}
            <div>
              <label className="text-[11px] font-medium text-slate-600 block mb-1.5 text-center">
                Enter 6-Digit Code
              </label>
              
              {/* Single formatted input with large spaced numbers */}
              <div className="relative">
                <input
                  ref={otpInputRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                    setOtpCode(val);
                  }}
                  placeholder="••••••"
                  className="w-full h-12 text-center text-2xl font-mono tracking-[0.5em] font-bold bg-slate-50 border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-300 focus:outline-none focus:border-[#2f55d4] focus:bg-white transition-all shadow-2xs"
                />
              </div>

              {/* Countdown / Expiry indicator */}
              <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500">
                <span>
                  Expires in:{" "}
                  <strong className={otpCountdown < 30 ? "text-red-500" : "text-slate-700"}>
                    {formatTime(otpCountdown)}
                  </strong>
                </span>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isResendingOtp || otpCountdown > 120}
                  className="text-blue-600 hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer flex items-center gap-1"
                >
                  {isResendingOtp && <Loader2 className="w-3 h-3 animate-spin" />}
                  Resend Code
                </button>
              </div>
            </div>

            {/* Verify & Sign In Button */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={isOtpVerifying || otpCode.replace(/\D/g, "").length !== 6}
                className="w-full h-10 bg-[#0d2240] hover:bg-[#1a3a5c] text-white font-medium text-xs rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isOtpVerifying ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                    Verifying Code...
                  </>
                ) : (
                  <>
                    <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                    Verify & Sign In
                  </>
                )}
              </Button>
            </div>

            {/* Back Button */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsOtpStep(false);
                  setOtpCode("");
                }}
                className="text-xs text-slate-600 hover:text-slate-900 hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" />
                Back to Sign In
              </button>
            </div>
          </form>
        </div>
      ) : !isSignup ? (
        /* ────────────────── 2. SIGN IN VIEW (Screenshot 1) ────────────────── */
        <div className="w-full max-w-sm flex flex-col items-center animate-in fade-in duration-200">
          
          {/* Brand Logo Header */}
          <div className="flex flex-col items-center justify-center mb-6">
            <img src="/logo.png" alt="MakaziFlow" className="h-24 w-auto object-contain" />
          </div>

          {/* Role Switcher Tabs */}
          <div className="inline-flex rounded-md shadow-xs mb-6">
            <button
              type="button"
              onClick={() => setRole("admin")}
              className={`px-5 py-2 text-xs font-semibold rounded-l-md transition-colors cursor-pointer ${
                role === "admin"
                  ? "bg-[#0d2240] text-white"
                  : "bg-slate-500 text-white hover:bg-slate-600"
              }`}
            >
              Landlord / Manager
            </button>
            <button
              type="button"
              onClick={() => setRole("tenant")}
              className={`px-6 py-2 text-xs font-semibold rounded-r-md transition-colors cursor-pointer ${
                role === "tenant"
                  ? "bg-[#0d2240] text-white"
                  : "bg-slate-500 text-white hover:bg-slate-600"
              }`}
            >
              Tenant
            </button>
          </div>

          {/* Session Replaced / Idle Timeout Banner */}
          {sessionNotice && (
            <div className="w-full mb-4 px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2 shadow-2xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{sessionNotice}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSignIn} className="w-full space-y-3.5">
            {/* Username / Email Input */}
            <div>
              <input
                type="text"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                placeholder="Enter username"
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors shadow-2xs"
              />
            </div>

            {/* Password Input */}
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full h-10 px-3 pr-10 text-xs bg-white border border-slate-300 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Cloudflare Turnstile Bot Protection */}
            <CloudflareTurnstile key="login-turnstile" onVerify={(token) => setTurnstileToken(token)} onExpire={() => setTurnstileToken("")} />

            {/* Sign In Button */}
            <div className="pt-1">
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-10 bg-[#0d2240] hover:bg-[#1a3a5c] text-white font-medium text-xs rounded-md shadow-xs transition-colors cursor-pointer"
              >
                {isLoading && <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />}
                Sign In
              </Button>
            </div>

            {/* Bottom Links */}
            <div className="flex items-center justify-between pt-2 text-xs text-slate-700">
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(usernameOrEmail);
                  setShowForgotDialog(true);
                }}
                className="hover:underline cursor-pointer"
              >
                Forgot Password
              </button>

              <button
                type="button"
                onClick={() => setIsSignup(true)}
                className="hover:underline cursor-pointer"
              >
                Register
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* ────────────────── 3. CREATE ACCOUNT VIEW (Screenshot 2) ────────────────── */
        <div className="w-full max-w-md flex flex-col items-center animate-in fade-in duration-200">
          
          {/* Brand Logo Header */}
          <div className="flex flex-col items-center justify-center mb-1">
            <img src="/logo.png" alt="MakaziFlow" className="h-20 w-auto object-contain" />
          </div>

          <h2 className="text-base font-normal text-slate-800 mb-4">
            Create Account
          </h2>

          {/* Selected Plan Banner if arriving from Pricing */}
          {selectedPlanInfo && (
            <div className="w-full mb-4 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Selected Plan: <span className="uppercase font-bold text-blue-700">{selectedPlanInfo.plan}</span> ({selectedPlanInfo.cycle})
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                14-Day Free Trial
              </span>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSignUp} className="w-full space-y-4">
            
            {/* Input 1: Enter your Username */}
            <div>
              <input
                type="text"
                value={signupUsername}
                onChange={(e) => setSignupUsername(e.target.value)}
                placeholder="Enter your Username"
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors shadow-2xs"
              />
            </div>

            {/* Input 2: Enter your email */}
            <div>
              <input
                type="email"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors shadow-2xs"
              />
            </div>

            {/* Input 3: Phone with country code */}
            <div>
              <div className="flex items-center rounded-md border border-slate-300 bg-white overflow-hidden shadow-2xs focus-within:border-blue-500">
                <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 border-r border-slate-200 text-xs text-slate-700">
                  {(() => {
                    const selectedCountry =
                      SIGNUP_COUNTRIES.find((c) => c.dial === signupCountryCode) || SIGNUP_COUNTRIES[0];
                    return (
                      <img
                        src={getFlagUrl(selectedCountry.code)}
                        alt={selectedCountry.name}
                        className="w-5 h-3.5 object-cover rounded-[2px] shadow-2xs shrink-0"
                      />
                    );
                  })()}
                  <select
                    value={signupCountryCode}
                    onChange={(e) => setSignupCountryCode(e.target.value)}
                    className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
                  >
                    {SIGNUP_COUNTRIES.map((country) => (
                      <option key={country.code} value={country.dial}>
                        {country.dial}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="tel"
                  value={signupPhone}
                  onChange={(e) => setSignupPhone(e.target.value)}
                  placeholder="712345678"
                  className="flex-1 h-10 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                The phone number should be in international format: country code then phone number.
              </p>
            </div>

            {/* Input 4: Enter Password */}
            <div>
              <div className="relative">
                <input
                  type={showSignupPassword ? "text" : "password"}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full h-10 px-3 pr-10 text-xs bg-white border border-slate-300 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword(!showSignupPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                The password should be unique and be at least 8 characters .
              </p>
            </div>

            {/* Checkbox: Terms & Privacy */}
            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                id="terms-check"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-[#4f46e5] focus:ring-[#4f46e5] cursor-pointer"
              />
              <label htmlFor="terms-check" className="text-xs text-slate-600 leading-snug cursor-pointer">
                I agree to the{" "}
                <Link href="/terms" target="_blank" className="text-slate-900 font-semibold hover:underline">
                  Terms and Conditions
                </Link>{" "}
                and{" "}
                <Link href="/privacy" target="_blank" className="text-slate-900 font-semibold hover:underline">
                  Privacy Policy
                </Link>{" "}
                of MakaziFlow
              </label>
            </div>

            {/* Cloudflare Turnstile Bot Protection */}
            <CloudflareTurnstile key="signup-turnstile" onVerify={(token) => setTurnstileToken(token)} onExpire={() => setTurnstileToken("")} />

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-10 bg-[#00a99d] hover:bg-[#008f85] text-white font-medium text-xs rounded-md shadow-xs transition-colors cursor-pointer"
              >
                {isLoading && <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />}
                Create Account
              </Button>
            </div>

            {/* Bottom Links */}
            <div className="flex items-center justify-between pt-2 text-xs text-slate-700">
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(signupEmail);
                  setShowForgotDialog(true);
                }}
                className="hover:underline cursor-pointer"
              >
                Forgot Password
              </button>

              <button
                type="button"
                onClick={() => setIsSignup(false)}
                className="hover:underline cursor-pointer"
              >
                Login
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Password reset link request */}
      <Dialog 
        open={showForgotDialog} 
        onOpenChange={(open) => {
          setShowForgotDialog(open);
          if (!open) resetForgotState();
        }}
      >
        <DialogContent className="max-w-md p-6 bg-white border border-slate-200 rounded-xl shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#00a99d]" />
              {forgotLinkSent ? "Check Your Email" : "Reset Your Password"}
            </DialogTitle>
            {!forgotLinkSent && (
              <DialogDescription className="text-xs text-slate-500">
                Enter your registered email address to receive a secure password reset link.
              </DialogDescription>
            )}
          </DialogHeader>

          {forgotLinkSent ? (
            <div className="space-y-4 pt-2">
              <p className="text-sm leading-6 text-slate-600">
                If an account is registered for{" "}
                <strong className="text-slate-900">{maskEmail(forgotEmail)}</strong>, a reset link has been sent. The link expires after 30 minutes.
              </p>
              <DialogFooter>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setShowForgotDialog(false);
                    resetForgotState();
                  }}
                  className="bg-[#00a99d] hover:bg-[#008f85] text-white text-xs font-semibold"
                >
                  Close
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1 block" htmlFor="forgot-password-email">
                  Email Address
                </label>
                <input
                  id="forgot-password-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00a99d]"
                />
              </div>
              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowForgotDialog(false);
                    resetForgotState();
                  }}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isForgotLoading}
                  size="sm"
                  className="bg-[#00a99d] hover:bg-[#008f85] text-white text-xs font-semibold"
                >
                  {isForgotLoading && <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />}
                  Send Reset Link
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
      </div>
      <p className="pb-5 text-center text-xs text-slate-500">
        Need help?{" "}
        <a
          href={BUSINESS_CONTACT.supportEmailHref}
          className="font-semibold text-[#0d2240] underline underline-offset-2 select-text"
        >
          {BUSINESS_CONTACT.supportEmail}
        </a>
      </p>
    </div>
  );
}
