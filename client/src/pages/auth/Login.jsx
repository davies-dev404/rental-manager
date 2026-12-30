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
import DwelloLogo from "@/components/DwelloLogo";
import CloudflareTurnstile from "@/components/auth/CloudflareTurnstile";
import OtpDigitInput from "@/components/auth/OtpDigitInput";
import SEO from "@/components/SEO";
import MaintenanceBanner from "@/components/MaintenanceBanner";
import { getFlagUrl } from "@/components/public/CountryPhoneInput";
import { BUSINESS_CONTACT } from "@/config/business";
import { maskEmail } from "@/lib/maskEmail";

const SIGNUP_COUNTRIES = [
  // Priority / Featured Countries
  { dial: "+254", code: "KE", name: "Kenya" },
  { dial: "+255", code: "TZ", name: "Tanzania" },
  { dial: "+256", code: "UG", name: "Uganda" },
  { dial: "+250", code: "RW", name: "Rwanda" },
  { dial: "+1", code: "US", name: "United States" },
  { dial: "+44", code: "GB", name: "United Kingdom" },

  // All Other Countries (Alphabetical)
  { dial: "+93", code: "AF", name: "Afghanistan" },
  { dial: "+355", code: "AL", name: "Albania" },
  { dial: "+213", code: "DZ", name: "Algeria" },
  { dial: "+376", code: "AD", name: "Andorra" },
  { dial: "+244", code: "AO", name: "Angola" },
  { dial: "+1-268", code: "AG", name: "Antigua and Barbuda" },
  { dial: "+54", code: "AR", name: "Argentina" },
  { dial: "+374", code: "AM", name: "Armenia" },
  { dial: "+61", code: "AU", name: "Australia" },
  { dial: "+43", code: "AT", name: "Austria" },
  { dial: "+994", code: "AZ", name: "Azerbaijan" },
  { dial: "+1-242", code: "BS", name: "Bahamas" },
  { dial: "+973", code: "BH", name: "Bahrain" },
  { dial: "+880", code: "BD", name: "Bangladesh" },
  { dial: "+1-246", code: "BB", name: "Barbados" },
  { dial: "+375", code: "BY", name: "Belarus" },
  { dial: "+32", code: "BE", name: "Belgium" },
  { dial: "+501", code: "BZ", name: "Belize" },
  { dial: "+229", code: "BJ", name: "Benin" },
  { dial: "+975", code: "BT", name: "Bhutan" },
  { dial: "+591", code: "BO", name: "Bolivia" },
  { dial: "+387", code: "BA", name: "Bosnia and Herzegovina" },
  { dial: "+267", code: "BW", name: "Botswana" },
  { dial: "+55", code: "BR", name: "Brazil" },
  { dial: "+673", code: "BN", name: "Brunei" },
  { dial: "+359", code: "BG", name: "Bulgaria" },
  { dial: "+226", code: "BF", name: "Burkina Faso" },
  { dial: "+257", code: "BI", name: "Burundi" },
  { dial: "+238", code: "CV", name: "Cabo Verde" },
  { dial: "+855", code: "KH", name: "Cambodia" },
  { dial: "+237", code: "CM", name: "Cameroon" },
  { dial: "+1", code: "CA", name: "Canada" },
  { dial: "+236", code: "CF", name: "Central African Republic" },
  { dial: "+235", code: "TD", name: "Chad" },
  { dial: "+56", code: "CL", name: "Chile" },
  { dial: "+86", code: "CN", name: "China" },
  { dial: "+57", code: "CO", name: "Colombia" },
  { dial: "+269", code: "KM", name: "Comoros" },
  { dial: "+242", code: "CG", name: "Congo (Republic of the)" },
  { dial: "+243", code: "CD", name: "Congo (Democratic Republic of the)" },
  { dial: "+506", code: "CR", name: "Costa Rica" },
  { dial: "+225", code: "CI", name: "Côte d'Ivoire" },
  { dial: "+385", code: "HR", name: "Croatia" },
  { dial: "+53", code: "CU", name: "Cuba" },
  { dial: "+357", code: "CY", name: "Cyprus" },
  { dial: "+420", code: "CZ", name: "Czechia" },
  { dial: "+45", code: "DK", name: "Denmark" },
  { dial: "+253", code: "DJ", name: "Djibouti" },
  { dial: "+1-767", code: "DM", name: "Dominica" },
  { dial: "+1-809", code: "DO", name: "Dominican Republic" },
  { dial: "+593", code: "EC", name: "Ecuador" },
  { dial: "+20", code: "EG", name: "Egypt" },
  { dial: "+503", code: "SV", name: "El Salvador" },
  { dial: "+240", code: "GQ", name: "Equatorial Guinea" },
  { dial: "+291", code: "ER", name: "Eritrea" },
  { dial: "+372", code: "EE", name: "Estonia" },
  { dial: "+268", code: "SZ", name: "Eswatini" },
  { dial: "+251", code: "ET", name: "Ethiopia" },
  { dial: "+679", code: "FJ", name: "Fiji" },
  { dial: "+358", code: "FI", name: "Finland" },
  { dial: "+33", code: "FR", name: "France" },
  { dial: "+241", code: "GA", name: "Gabon" },
  { dial: "+220", code: "GM", name: "Gambia" },
  { dial: "+995", code: "GE", name: "Georgia" },
  { dial: "+49", code: "DE", name: "Germany" },
  { dial: "+233", code: "GH", name: "Ghana" },
  { dial: "+30", code: "GR", name: "Greece" },
  { dial: "+1-473", code: "GD", name: "Grenada" },
  { dial: "+502", code: "GT", name: "Guatemala" },
  { dial: "+224", code: "GN", name: "Guinea" },
  { dial: "+245", code: "GW", name: "Guinea-Bissau" },
  { dial: "+592", code: "GY", name: "Guyana" },
  { dial: "+509", code: "HT", name: "Haiti" },
  { dial: "+504", code: "HN", name: "Honduras" },
  { dial: "+36", code: "HU", name: "Hungary" },
  { dial: "+354", code: "IS", name: "Iceland" },
  { dial: "+91", code: "IN", name: "India" },
  { dial: "+62", code: "ID", name: "Indonesia" },
  { dial: "+98", code: "IR", name: "Iran" },
  { dial: "+964", code: "IQ", name: "Iraq" },
  { dial: "+353", code: "IE", name: "Ireland" },
  { dial: "+972", code: "IL", name: "Israel" },
  { dial: "+39", code: "IT", name: "Italy" },
  { dial: "+1-876", code: "JM", name: "Jamaica" },
  { dial: "+81", code: "JP", name: "Japan" },
  { dial: "+962", code: "JO", name: "Jordan" },
  { dial: "+7", code: "KZ", name: "Kazakhstan" },
  { dial: "+686", code: "KI", name: "Kiribati" },
  { dial: "+850", code: "KP", name: "Korea (North)" },
  { dial: "+82", code: "KR", name: "Korea (South)" },
  { dial: "+965", code: "KW", name: "Kuwait" },
  { dial: "+996", code: "KG", name: "Kyrgyzstan" },
  { dial: "+856", code: "LA", name: "Laos" },
  { dial: "+371", code: "LV", name: "Latvia" },
  { dial: "+961", code: "LB", name: "Lebanon" },
  { dial: "+266", code: "LS", name: "Lesotho" },
  { dial: "+231", code: "LR", name: "Liberia" },
  { dial: "+218", code: "LY", name: "Libya" },
  { dial: "+423", code: "LI", name: "Liechtenstein" },
  { dial: "+370", code: "LT", name: "Lithuania" },
  { dial: "+352", code: "LU", name: "Luxembourg" },
  { dial: "+261", code: "MG", name: "Madagascar" },
  { dial: "+265", code: "MW", name: "Malawi" },
  { dial: "+60", code: "MY", name: "Malaysia" },
  { dial: "+960", code: "MV", name: "Maldives" },
  { dial: "+223", code: "ML", name: "Mali" },
  { dial: "+356", code: "MT", name: "Malta" },
  { dial: "+692", code: "MH", name: "Marshall Islands" },
  { dial: "+222", code: "MR", name: "Mauritania" },
  { dial: "+230", code: "MU", name: "Mauritius" },
  { dial: "+52", code: "MX", name: "Mexico" },
  { dial: "+691", code: "FM", name: "Micronesia" },
  { dial: "+373", code: "MD", name: "Moldova" },
  { dial: "+377", code: "MC", name: "Monaco" },
  { dial: "+976", code: "MN", name: "Mongolia" },
  { dial: "+382", code: "ME", name: "Montenegro" },
  { dial: "+212", code: "MA", name: "Morocco" },
  { dial: "+258", code: "MZ", name: "Mozambique" },
  { dial: "+95", code: "MM", name: "Myanmar" },
  { dial: "+264", code: "NA", name: "Namibia" },
  { dial: "+674", code: "NR", name: "Nauru" },
  { dial: "+977", code: "NP", name: "Nepal" },
  { dial: "+31", code: "NL", name: "Netherlands" },
  { dial: "+64", code: "NZ", name: "New Zealand" },
  { dial: "+505", code: "NI", name: "Nicaragua" },
  { dial: "+227", code: "NE", name: "Niger" },
  { dial: "+234", code: "NG", name: "Nigeria" },
  { dial: "+389", code: "MK", name: "North Macedonia" },
  { dial: "+47", code: "NO", name: "Norway" },
  { dial: "+968", code: "OM", name: "Oman" },
  { dial: "+92", code: "PK", name: "Pakistan" },
  { dial: "+680", code: "PW", name: "Palau" },
  { dial: "+970", code: "PS", name: "Palestine" },
  { dial: "+507", code: "PA", name: "Panama" },
  { dial: "+675", code: "PG", name: "Papua New Guinea" },
  { dial: "+595", code: "PY", name: "Paraguay" },
  { dial: "+51", code: "PE", name: "Peru" },
  { dial: "+63", code: "PH", name: "Philippines" },
  { dial: "+48", code: "PL", name: "Poland" },
  { dial: "+351", code: "PT", name: "Portugal" },
  { dial: "+974", code: "QA", name: "Qatar" },
  { dial: "+40", code: "RO", name: "Romania" },
  { dial: "+7", code: "RU", name: "Russia" },
  { dial: "+1-869", code: "KN", name: "Saint Kitts and Nevis" },
  { dial: "+1-758", code: "LC", name: "Saint Lucia" },
  { dial: "+1-784", code: "VC", name: "Saint Vincent and the Grenadines" },
  { dial: "+685", code: "WS", name: "Samoa" },
  { dial: "+378", code: "SM", name: "San Marino" },
  { dial: "+239", code: "ST", name: "Sao Tome and Principe" },
  { dial: "+966", code: "SA", name: "Saudi Arabia" },
  { dial: "+221", code: "SN", name: "Senegal" },
  { dial: "+381", code: "RS", name: "Serbia" },
  { dial: "+248", code: "SC", name: "Seychelles" },
  { dial: "+232", code: "SL", name: "Sierra Leone" },
  { dial: "+65", code: "SG", name: "Singapore" },
  { dial: "+421", code: "SK", name: "Slovakia" },
  { dial: "+386", code: "SI", name: "Slovenia" },
  { dial: "+677", code: "SB", name: "Solomon Islands" },
  { dial: "+252", code: "SO", name: "Somalia" },
  { dial: "+27", code: "ZA", name: "South Africa" },
  { dial: "+211", code: "SS", name: "South Sudan" },
  { dial: "+34", code: "ES", name: "Spain" },
  { dial: "+94", code: "LK", name: "Sri Lanka" },
  { dial: "+249", code: "SD", name: "Sudan" },
  { dial: "+597", code: "SR", name: "Suriname" },
  { dial: "+46", code: "SE", name: "Sweden" },
  { dial: "+41", code: "CH", name: "Switzerland" },
  { dial: "+963", code: "SY", name: "Syria" },
  { dial: "+992", code: "TJ", name: "Tajikistan" },
  { dial: "+66", code: "TH", name: "Thailand" },
  { dial: "+670", code: "TL", name: "Timor-Leste" },
  { dial: "+228", code: "TG", name: "Togo" },
  { dial: "+676", code: "TO", name: "Tonga" },
  { dial: "+1-868", code: "TT", name: "Trinidad and Tobago" },
  { dial: "+216", code: "TN", name: "Tunisia" },
  { dial: "+90", code: "TR", name: "Turkey" },
  { dial: "+993", code: "TM", name: "Turkmenistan" },
  { dial: "+688", code: "TV", name: "Tuvalu" },
  { dial: "+380", code: "UA", name: "Ukraine" },
  { dial: "+971", code: "AE", name: "United Arab Emirates" },
  { dial: "+598", code: "UY", name: "Uruguay" },
  { dial: "+998", code: "UZ", name: "Uzbekistan" },
  { dial: "+678", code: "VU", name: "Vanuatu" },
  { dial: "+379", code: "VA", name: "Vatican City" },
  { dial: "+58", code: "VE", name: "Venezuela" },
  { dial: "+84", code: "VN", name: "Vietnam" },
  { dial: "+967", code: "YE", name: "Yemen" },
  { dial: "+260", code: "ZM", name: "Zambia" },
  { dial: "+263", code: "ZW", name: "Zimbabwe" }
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
          title: "Welcome Back",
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
      resetForgotState();
      setShowForgotDialog(false);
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
    <div className="min-h-screen w-full flex flex-col bg-white font-sans antialiased">
      <MaintenanceBanner variant="public" />
      <SEO
        title={isSignup ? "Create Your Account - Start Managing Properties" : "Sign In to MakaziFlow"}
        canonicalPath="/login"
        description="Access your MakaziFlow account to track rental collections, send M-Pesa receipts, manage leases, and monitor property performance."
      />

      <div className="flex-1 w-full flex">
        {/* Clean centered SHA-style form column */}
        <div className="flex-1 flex flex-col justify-between px-4 sm:px-10 lg:px-16 py-6">
          <div />

          <div className="w-full max-w-sm mx-auto space-y-6">
            <div className="flex flex-col items-center text-center">
              <DwelloLogo className="justify-center" />
            </div>

            {isOtpStep ? (
              <div className="w-full space-y-5 animate-in fade-in duration-200">
                <div className="w-full space-y-2.5 text-left">
                  <div className="w-full inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F7F5] text-[#007a71] text-[11px] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    Two-step verification
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">Enter your code</h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    We have sent a 6-digit one-time code to{" "}
                    <strong className="text-slate-700">{maskEmail(otpEmail)}</strong>.
                  </p>
                </div>

                <form onSubmit={handleVerifyOtp} className="w-full space-y-5">
                  {fallbackOtp && (
                    <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-amber-900 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                          Backup Code:
                          <span className="font-mono text-sm tracking-widest font-bold bg-amber-200/80 px-2 py-0.5 rounded">
                            {fallbackOtp}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setOtpCode(fallbackOtp)}
                          className="text-[11px] font-bold text-[#008f85] hover:underline cursor-pointer"
                        >
                          Auto-Fill
                        </button>
                      </div>
                      <p className="text-[10px] text-amber-700">
                        Provided in case email delivery is delayed.
                      </p>
                    </div>
                  )}

                  <div className="py-1">
                    <OtpDigitInput
                      value={otpCode}
                      onChange={setOtpCode}
                      length={6}
                      disabled={isOtpVerifying}
                      autoFocus
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsOtpStep(false);
                        setOtpCode("");
                      }}
                      className="h-10 rounded-lg border-slate-300 text-slate-700 text-sm cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isOtpVerifying || otpCode.replace(/\D/g, "").length !== 6}
                      className="h-10 bg-[#00a99d] hover:bg-[#008f85] text-white font-semibold text-sm rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {isOtpVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Verify
                    </Button>
                  </div>

                  <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                    <span>
                      Resend OTP in{" "}
                      <strong className={otpCountdown < 30 ? "text-red-500 font-semibold" : "text-slate-700 font-semibold"}>
                        {formatTime(otpCountdown)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isResendingOtp || otpCountdown > 120}
                      className="font-semibold text-[#008f85] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer inline-flex items-center gap-1"
                    >
                      {isResendingOtp && <Loader2 className="w-3 h-3 animate-spin" />}
                      Resend code
                    </button>
                  </div>
                </form>
              </div>
            ) : !isSignup ? (
              <form onSubmit={handleSignIn} className="space-y-4 animate-in fade-in duration-200">
                <div className="space-y-1 text-center">
                  <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
                  <p className="text-xs text-slate-500">
                    Sign in to your MakaziFlow account.
                  </p>
                </div>

                {/* Role Switcher Tabs */}
                <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setRole("admin")}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${role === "admin"
                        ? "bg-[#0d2240] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    Landlord / Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("tenant")}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${role === "tenant"
                        ? "bg-[#0d2240] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    Tenant
                  </button>
                </div>

                {/* Session Replaced / Idle Timeout Banner */}
                {sessionNotice && (
                  <div className="w-full px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{sessionNotice}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="login-identifier" className="text-xs font-semibold text-slate-700 block">
                    Email or username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="login-identifier"
                    type="text"
                    value={usernameOrEmail}
                    onChange={(e) => setUsernameOrEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-password" className="text-xs font-semibold text-slate-700 block">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full h-10 px-3 pr-10 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(usernameOrEmail);
                      setShowForgotDialog(true);
                    }}
                    className="text-xs font-semibold text-[#008f85] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Cloudflare Turnstile Bot Protection */}
                <CloudflareTurnstile key="login-turnstile" onVerify={(token) => setTurnstileToken(token)} onExpire={() => setTurnstileToken("")} />

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-10 bg-[#0d2240] hover:bg-[#1a3a5c] text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                >
                  {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Sign in
                </Button>

                <div className="pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
                  Don't have an account yet?{" "}
                  <button
                    type="button"
                    onClick={() => setIsSignup(true)}
                    className="font-semibold text-[#008f85] hover:underline cursor-pointer"
                  >
                    Create an account
                  </button>
                </div>
              </form>
            ) : (
              /* ────────────────── 3. CREATE ACCOUNT VIEW (SHA-style layout) ────────────────── */
              <form onSubmit={handleSignUp} className="space-y-4 animate-in fade-in duration-200">
                <div className="space-y-1 text-center">
                  <h1 className="text-2xl font-bold text-slate-900">Create account</h1>
                  <p className="text-xs text-slate-500">
                    Start managing your properties, tenants, and payments with MakaziFlow.
                  </p>
                </div>

                {/* Selected Plan Banner if arriving from Pricing */}
                {selectedPlanInfo && (
                  <div className="w-full px-3.5 py-2 rounded-lg bg-[#E6F7F5] border border-[#00a99d]/30 text-xs text-[#0B2228] flex items-center justify-between gap-2">
                    <span className="font-semibold flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full bg-[#00a99d]" />
                      Plan: <span className="uppercase font-bold text-[#007A71]">{selectedPlanInfo.plan}</span> ({selectedPlanInfo.cycle})
                    </span>
                    <span className="text-[10px] font-bold text-[#007A71] bg-white px-2 py-0.5 rounded-full shrink-0">
                      14-Day Trial
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="signup-username" className="text-xs font-semibold text-slate-700 block">
                    Username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="signup-username"
                    type="text"
                    value={signupUsername}
                    onChange={(e) => setSignupUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="signup-email" className="text-xs font-semibold text-slate-700 block">
                    Email address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="signup-phone" className="text-xs font-semibold text-slate-700 block">
                    Phone number <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden focus-within:border-[#00a99d] focus-within:ring-2 focus-within:ring-[#00a99d]/20">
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
                      id="signup-phone"
                      type="tel"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                      placeholder="712345678"
                      className="flex-1 h-10 px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    International format: country code then phone number.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="signup-password" className="text-xs font-semibold text-slate-700 block">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showSignupPassword ? "text" : "password"}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="At least 12 characters"
                      className="w-full h-10 px-3 pr-10 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/20 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                      aria-label={showSignupPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {signupPassword && (() => {
                    const checks = [
                      { label: "12+ characters", ok: signupPassword.length >= 12 },
                      { label: "Uppercase (A-Z)", ok: /[A-Z]/.test(signupPassword) },
                      { label: "Lowercase (a-z)", ok: /[a-z]/.test(signupPassword) },
                      { label: "Number (0-9)", ok: /[0-9]/.test(signupPassword) },
                      { label: "Symbol (!@#$...)", ok: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(signupPassword) }
                    ];
                    const passed = checks.filter((c) => c.ok).length;
                    const barColor = passed <= 2 ? "bg-rose-500" : passed <= 4 ? "bg-amber-500" : "bg-emerald-500";
                    return (
                      <div className="pt-1 space-y-1.5">
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-200 ${barColor}`} style={{ width: `${(passed / 5) * 100}%` }} />
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10.5px]">
                          {checks.map((c) => (
                            <span key={c.label} className={c.ok ? "text-emerald-700 font-medium" : "text-slate-400"}>
                              {c.ok ? "✓" : "○"} {c.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="flex items-start gap-2 pt-0.5">
                  <input
                    type="checkbox"
                    id="terms-check"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#00a99d] focus:ring-[#00a99d] cursor-pointer"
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

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-10 bg-[#00a99d] hover:bg-[#008f85] text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                >
                  {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create account
                </Button>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(signupEmail);
                      setShowForgotDialog(true);
                    }}
                    className="hover:text-slate-800 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSignup(false)}
                    className="font-semibold text-[#008f85] hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>
              </form>
            )}
          </div>

          <p className="pt-6 text-center text-xs text-slate-500">
            Need help?{" "}
            <a
              href={BUSINESS_CONTACT.supportEmailHref}
              className="font-semibold text-[#0d2240] underline underline-offset-2 select-text"
            >
              {BUSINESS_CONTACT.supportEmail}
            </a>
          </p>
        </div>
      </div>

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
              Reset Your Password
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enter your registered email address to receive a secure password reset link.
            </DialogDescription>
          </DialogHeader>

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
        </DialogContent>
      </Dialog>
    </div>
  );
}
