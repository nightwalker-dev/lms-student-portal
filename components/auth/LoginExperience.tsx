"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { sanitizeNextPath } from "@/lib/utils";
import {
  applyPreferencesToDocument,
  readCachedPreferences,
} from "@/lib/preferences";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { UiverseAuthForm } from "@/components/ui/uiverse-auth-form";

const HERO_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260813_052122_e77a27e6-17f1-4794-889b-3ceaa0e9e8cb.mp4";

type AuthMode = "login" | "signup" | "verify" | "forgot";

interface LoginExperienceProps {
  initialError?: string;
  nextPath?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  missing_oauth_code:
    "Sign-in was cancelled or incomplete. Please try again.",
  oauth_exchange_failed:
    "We could not verify your session. Ensure Google/Email auth is enabled in Supabase and try again.",
  no_session:
    "Your session could not be established. Please sign in again.",
};

export function LoginExperience({
  initialError,
  nextPath,
}: LoginExperienceProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formStyle, setFormStyle] = useState<"glass" | "vault">("glass");

  useEffect(() => {
    const cached = readCachedPreferences();
    if (cached.loginFormStyle === "vault") {
      setFormStyle("vault");
    }
  }, []);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);

  const [errorMsg, setErrorMsg] = useState<string | null>(
    initialError
      ? ERROR_MESSAGES[initialError] ?? "Unable to sign in. Please try again."
      : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const hl1Ref = useRef<HTMLSpanElement>(null);
  const hl2Ref = useRef<HTMLSpanElement>(null);
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    setTurnstileToken(null);
  }, []);

  function resetTurnstile() {
    setTurnstileToken(null);
    setTurnstileKey((k) => k + 1);
  }

  function switchMode(next: AuthMode) {
    setMode(next);
    setErrorMsg(null);
    setSuccessMsg(null);
  }

  // Guarantee default autoplay for all videos on the login screen across Chrome, Safari, Edge, and iOS
  useEffect(() => {
    const videos = Array.from(
      document.querySelectorAll<HTMLVideoElement>("video")
    );
    if (videoRef.current && !videos.includes(videoRef.current)) {
      videos.unshift(videoRef.current);
    }
    if (videos.length === 0) return;

    const cleanups: Array<() => void> = [];

    for (const video of videos) {
      video.defaultMuted = true;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.loop = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "true");
      video.setAttribute("autoplay", "");
      video.setAttribute("loop", "");

      const tryPlay = () => {
        if (document.visibilityState === "hidden") return;
        video.muted = true;
        if (video.paused) {
          const p = video.play();
          if (p && typeof p.catch === "function") {
            p.catch(() => {});
          }
        }
      };

      const handleUnexpectedPause = () => {
        if (!video.ended && document.visibilityState === "visible") {
          tryPlay();
        }
      };

      if (video.readyState === 0) {
        video.load();
      }
      tryPlay();

      video.addEventListener("loadedmetadata", tryPlay);
      video.addEventListener("loadeddata", tryPlay);
      video.addEventListener("canplay", tryPlay);
      video.addEventListener("canplaythrough", tryPlay);
      video.addEventListener("pause", handleUnexpectedPause);
      document.addEventListener("visibilitychange", tryPlay);
      window.addEventListener("focus", tryPlay);
      window.addEventListener("pointerdown", tryPlay, { passive: true });
      window.addEventListener("touchstart", tryPlay, { passive: true });
      window.addEventListener("keydown", tryPlay, { passive: true });

      cleanups.push(() => {
        video.removeEventListener("loadedmetadata", tryPlay);
        video.removeEventListener("loadeddata", tryPlay);
        video.removeEventListener("canplay", tryPlay);
        video.removeEventListener("canplaythrough", tryPlay);
        video.removeEventListener("pause", handleUnexpectedPause);
        document.removeEventListener("visibilitychange", tryPlay);
        window.removeEventListener("focus", tryPlay);
        window.removeEventListener("pointerdown", tryPlay);
        window.removeEventListener("touchstart", tryPlay);
        window.removeEventListener("keydown", tryPlay);
      });
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  // One-shot WAAPI entrance animation following the Signal login blueprint (respects prefers-reduced-motion)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!Element.prototype.animate) return;

    const ease = "cubic-bezier(0.16, 1, 0.3, 1)";
    const softEase = "cubic-bezier(0.22, 1, 0.36, 1)";
    const compact = window.matchMedia("(max-width: 1023px)").matches;
    const animations: Animation[] = [];

    const run = (
      el: HTMLElement | null,
      from: Keyframe,
      to: Keyframe,
      delay: number,
      duration: number,
      easing: string
    ) => {
      if (!el) return;
      const anim = el.animate([from, to], {
        delay,
        duration,
        easing,
        fill: "both",
      });
      animations.push(anim);
    };

    const start = () => {
      run(
        cardRef.current,
        {
          opacity: 0,
          transform: compact
            ? "translateY(14px)"
            : "translateY(12px) scale(0.988)",
        },
        { opacity: 1, transform: "none" },
        40,
        820,
        ease
      );
      run(
        badgeRef.current,
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
        120,
        480,
        softEase
      );
      run(
        hl1Ref.current,
        {
          opacity: 0,
          transform: compact ? "translateY(12px)" : "translateY(16px)",
          clipPath: "inset(100% 0 0 0)",
        },
        { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0)" },
        240,
        760,
        ease
      );
      run(
        hl2Ref.current,
        {
          opacity: 0,
          transform: compact ? "translateY(12px)" : "translateY(16px)",
          clipPath: "inset(100% 0 0 0)",
        },
        { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0)" },
        330,
        760,
        ease
      );
      run(
        h1Ref.current,
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "none" },
        450,
        620,
        ease
      );
      run(
        subRef.current,
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "none" },
        540,
        560,
        ease
      );
      run(
        footerRef.current,
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
        880,
        480,
        softEase
      );

      Promise.allSettled(animations.map((a) => a.finished)).then(() => {
        animations.forEach((a) => a.cancel());
      });
    };

    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(start);
    });

    return () => {
      cancelAnimationFrame(raf);
      animations.forEach((a) => a.cancel());
    };
  }, []);

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!turnstileToken) {
      setErrorMsg("Please complete the Cloudflare security check first.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, turnstileToken }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: { code?: string; message?: string };
      };

      if (!res.ok) {
        if (json.error?.code === "EMAIL_NOT_VERIFIED") {
          setMode("verify");
          setSuccessMsg(
            "Enter the 6-digit verification code sent to your email, or click the verification link in your inbox."
          );
          setLoading(false);
          resetTurnstile();
          return;
        }
        setErrorMsg(json.error?.message ?? "Sign in failed.");
        setLoading(false);
        resetTurnstile();
        return;
      }

      router.replace(json.redirectTo ?? "/app");
      router.refresh();
    } catch {
      setErrorMsg("Network error while signing in.");
      setLoading(false);
      resetTurnstile();
    }
  }

  async function handleEmailSignup(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!turnstileToken) {
      setErrorMsg("Please complete the Cloudflare security check first.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          turnstileToken,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        requiresVerification?: boolean;
        redirectTo?: string | null;
        error?: { message?: string };
      };

      if (!res.ok) {
        setErrorMsg(json.error?.message ?? "Could not create account.");
        setLoading(false);
        resetTurnstile();
        return;
      }

      if (json.requiresVerification) {
        setMode("verify");
        setSuccessMsg(
          `Verification email sent to ${email}. Click the link in your inbox or enter the 6-digit code below.`
        );
        setLoading(false);
        resetTurnstile();
        return;
      }

      router.replace(json.redirectTo ?? "/pending");
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating account.");
      setLoading(false);
      resetTurnstile();
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token: otpCode }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: { message?: string };
      };

      if (!res.ok) {
        setErrorMsg(json.error?.message ?? "Invalid verification code.");
        setLoading(false);
        return;
      }

      router.replace(json.redirectTo ?? "/pending");
      router.refresh();
    } catch {
      setErrorMsg("Network error while verifying code.");
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!turnstileToken) {
      setErrorMsg("Complete the Cloudflare security check to resend the code.");
      return;
    }

    setResendBusy(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
      };

      if (!res.ok) {
        setErrorMsg(json.error?.message ?? "Could not resend verification email.");
      } else {
        setSuccessMsg("A fresh verification email has been sent to your inbox.");
      }
      resetTurnstile();
    } catch {
      setErrorMsg("Network error while resending email.");
    } finally {
      setResendBusy(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!turnstileToken) {
      setErrorMsg("Please complete the Cloudflare security check first.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: { message?: string };
      };

      if (!res.ok) {
        setErrorMsg(json.error?.message ?? "Could not send reset email.");
      } else {
        setSuccessMsg(
          json.message ??
            "If an account exists for that email, a password reset link has been sent."
        );
      }
      resetTurnstile();
    } catch {
      setErrorMsg("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!turnstileToken) {
      setErrorMsg(
        "Please complete the Cloudflare security check before signing in."
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const verifyRes = await fetch("/api/security/turnstile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: turnstileToken }),
      });

      if (!verifyRes.ok) {
        const errJson = (await verifyRes.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        setErrorMsg(
          errJson.error?.message ??
            "Cloudflare Turnstile verification failed. Please retry."
        );
        resetTurnstile();
        setGoogleLoading(false);
        return;
      }

      const supabase = createBrowserSupabase();
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      if (nextPath) {
        callbackUrl.searchParams.set("next", sanitizeNextPath(nextPath));
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
        resetTurnstile();
      }
    } catch {
      setErrorMsg("Could not connect to Google authentication.");
      setGoogleLoading(false);
      resetTurnstile();
    }
  }

  const headingTitle =
    mode === "signup"
      ? "Create Account"
      : mode === "verify"
        ? "Verify Your Email"
        : mode === "forgot"
          ? "Reset Password"
          : "Welcome Back!";

  const headingSub =
    mode === "signup" ? (
      <>
        <strong className="font-semibold text-[#0B0F14]">Sign up</strong> to
        join Tech Titans Pakistan and receive your Student ID.
      </>
    ) : mode === "verify" ? (
      <>
        Enter the verification code sent to{" "}
        <strong className="font-semibold text-[#0B0F14]">{email}</strong>.
      </>
    ) : mode === "forgot" ? (
      <>
        Enter your email and we&apos;ll send a secure{" "}
        <strong className="font-semibold text-[#0B0F14]">reset link</strong>.
      </>
    ) : (
      <>
        <strong className="font-semibold text-[#0B0F14]">Log in</strong> to
        continue your Tech Titans learning journey.
      </>
    );

  return (
    <div className="relative min-h-[100svh] w-full bg-[#FEFEFE] lg:fixed lg:inset-0 lg:overflow-hidden flex flex-col lg:flex-row">
      {/* LEFT HERO MEDIA PANEL (57.1038% on desktop per Signal blueprint) */}
      <section className="relative h-[clamp(250px,34svh,320px)] w-full shrink-0 overflow-hidden bg-[#0B0F14] lg:h-full lg:w-[57.1038%]">
        <video
          ref={videoRef}
          src={HERO_VIDEO_URL}
          className="absolute inset-0 h-full w-full object-cover object-center lg:object-[100%_50%]"
          autoPlay
          muted
          loop
          playsInline
          controls={false}
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          aria-label="Tech Titans Pakistan motion backdrop"
        >
          <source src={HERO_VIDEO_URL} type="video/mp4" />
        </video>

        {/* Restrained brand-tinted readability scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(11,15,20,0.12) 0%, rgba(11,15,20,0.28) 52%, rgba(11,15,20,0.82) 100%)",
          }}
        />

        {/* Hero Copy anchored bottom-left */}
        <div className="absolute inset-x-0 bottom-0 z-10 p-6 pb-12 sm:p-8 sm:pb-14 lg:p-10 lg:pb-12">
          <div
            ref={badgeRef}
            className="inline-flex h-9 items-center gap-2.5 rounded-full bg-[#0B0F14]/80 px-4 text-xs font-medium tracking-tight text-white backdrop-blur-md border border-white/15 shadow-md"
          >
            <span className="h-2 w-2 rounded-full bg-[#17996A]" />
            <span>Tech Titans Pakistan · Official Student Portal</span>
          </div>

          <div className="mt-4 flex flex-col gap-1">
            <span
              ref={hl1Ref}
              className="block text-[clamp(30px,5.2vw,64px)] font-semibold leading-[1.0] tracking-[-0.03em] text-white"
              style={{ fontFamily: "var(--font-outfit), sans-serif" }}
            >
              Learn, Build &amp; Lead
            </span>
            <span
              ref={hl2Ref}
              className="block text-[clamp(30px,5.2vw,64px)] font-semibold leading-[1.0] tracking-[-0.03em] text-[#7DD3FC]"
              style={{ fontFamily: "var(--font-outfit), sans-serif" }}
            >
              Connecting Pakistan Tech
            </span>
          </div>
        </div>
      </section>

      {/* RIGHT FROSTED-GLASS LOGIN PANE (42.8962% on desktop) */}
      <section className="relative z-20 -mt-7 flex flex-1 flex-col lg:mt-0 lg:h-full lg:w-[42.8962%] lg:p-3.5">
        <div
          ref={cardRef}
          className="flex flex-1 flex-col justify-between overflow-y-auto rounded-t-[28px] border border-black/[0.05] bg-white/95 px-6 py-6 backdrop-blur-2xl shadow-[0_-10px_28px_rgba(10,14,20,0.10)] sm:px-10 lg:rounded-[26px] lg:bg-[rgba(254,254,254,0.92)] lg:px-10 lg:py-7 lg:shadow-[1px_10px_24px_rgba(10,14,20,0.12),0_1px_3px_rgba(10,14,20,0.05)]"
        >
          {/* Top Brand Lockup + Login Card Style Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TechTitansLogo size="md" />
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/90 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setFormStyle("glass");
                    applyPreferencesToDocument({ loginFormStyle: "glass" }, true);
                  }}
                  className={`rounded-full px-2.5 py-0.5 transition cursor-pointer ${
                    formStyle === "glass"
                      ? "bg-white text-[#0B0F14] shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  Frosted Glass
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormStyle("vault");
                    applyPreferencesToDocument({ loginFormStyle: "vault" }, true);
                  }}
                  className={`rounded-full px-2.5 py-0.5 transition cursor-pointer ${
                    formStyle === "vault"
                      ? "bg-[#151921] text-white shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  Vault Mode
                </button>
              </div>
              <span className="rounded-full border border-[#0090D0]/20 bg-[#0090D0]/8 px-2.5 py-1 font-mono text-[11px] font-medium text-[#0090D0]">
                TTSP v1.0
              </span>
            </div>
          </div>

          {/* Center Auth Column */}
          <div className="mx-auto my-6 w-full max-w-[440px]">
            {(mode === "verify" || mode === "forgot") && (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#0090D0] hover:underline cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign in
              </button>
            )}

            <h1
              ref={h1Ref}
              className="text-center text-[clamp(28px,2.8vw,38px)] font-semibold tracking-[-0.04em] text-[#2C3343]"
              style={{ fontFamily: "var(--font-outfit), sans-serif" }}
            >
              {headingTitle}
            </h1>
            <p
              ref={subRef}
              className="mt-1.5 text-center text-[14px] leading-relaxed text-[#606060]"
            >
              {headingSub}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#C53030]/25 bg-[#C53030]/5 px-3.5 py-2.5 text-xs leading-relaxed text-[#C53030]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#17996A]/25 bg-[#17996A]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#106E4D]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{successMsg}</span>
              </div>
            )}

            {/* MODE: LOGIN or SIGNUP */}
            {(mode === "login" || mode === "signup") && formStyle === "vault" && (
              <div className="mt-5 space-y-3">
                <UiverseAuthForm
                  mode={mode}
                  fullName={fullName}
                  email={email}
                  password={password}
                  loading={loading}
                  disabled={!turnstileToken}
                  onFullNameChange={setFullName}
                  onEmailChange={setEmail}
                  onPasswordChange={setPassword}
                  onSubmit={
                    mode === "login" ? handleEmailLogin : handleEmailSignup
                  }
                  onSwitchMode={(next) => switchMode(next)}
                  onForgotPassword={() => switchMode("forgot")}
                >
                  <div className="pt-1 flex justify-center">
                    <TurnstileWidget
                      key={turnstileKey}
                      onVerify={handleTurnstileVerify}
                      onExpire={handleTurnstileExpire}
                      theme="dark"
                    />
                  </div>
                </UiverseAuthForm>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || !turnstileToken}
                  className="flex h-[50px] w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-6 text-[14px] font-semibold text-[#232424] shadow-xs transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>Continue with Google OAuth</span>
                  )}
                </button>
              </div>
            )}

            {(mode === "login" || mode === "signup") && formStyle === "glass" && (
              <form
                onSubmit={
                  mode === "login" ? handleEmailLogin : handleEmailSignup
                }
                className="mt-5 space-y-3"
              >
                {mode === "signup" && (
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    aria-label="Full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full name (e.g. Ayesha Khan)"
                    className="h-[52px] w-full rounded-[12px] border border-[#ACACAE] bg-[#FAFAFA] px-4 text-[16px] text-[#0B0F14] placeholder:text-[#606060] focus:border-[#0090D0] focus:bg-white focus:outline-none sm:text-[15px]"
                  />
                )}

                <input
                  type="email"
                  required
                  autoComplete="email"
                  aria-label="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Eg. student@gmail.com"
                  className="h-[52px] w-full rounded-[12px] border border-[#ACACAE] bg-[#FAFAFA] px-4 text-[16px] text-[#0B0F14] placeholder:text-[#606060] focus:border-[#0090D0] focus:bg-white focus:outline-none sm:text-[15px]"
                />

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    aria-label="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "signup"
                        ? "Password (8+ chars, letters & numbers)"
                        : "Password"
                    }
                    className="h-[52px] w-full rounded-[12px] border border-slate-200 bg-[#F9F9F9] px-4 pr-11 text-[16px] text-[#0B0F14] placeholder:text-[#606060] focus:border-[#0090D0] focus:bg-white focus:outline-none sm:text-[15px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.75} />
                    )}
                  </button>
                </div>

                {mode === "login" && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-medium text-[#0090D0] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {/* Cloudflare Turnstile Widget */}
                <div className="pt-1">
                  <TurnstileWidget
                    key={turnstileKey}
                    onVerify={handleTurnstileVerify}
                    onExpire={handleTurnstileExpire}
                    theme="light"
                  />
                </div>

                {/* Primary Dark Pill CTA (Signal blueprint) */}
                <button
                  type="submit"
                  disabled={loading || !turnstileToken}
                  className="group flex h-[56px] w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-[#283139] to-[#293340] px-6 text-[15px] font-medium text-white shadow-[0_8px_20px_rgba(18,26,34,0.16),0_2px_5px_rgba(18,26,34,0.10)] transition-all duration-200 hover:brightness-110 active:translate-y-[1px] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>
                        {mode === "login" ? "Login" : "Create Account"}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        strokeWidth={2.2}
                      />
                    </>
                  )}
                </button>

                {/* OR Divider */}
                <div className="flex items-center gap-3 py-1">
                  <span className="h-[1.5px] flex-1 bg-[#B1B1B2]/70" />
                  <span className="text-[11px] font-bold tracking-[0.08em] text-[#5A5A5B]">
                    OR
                  </span>
                  <span className="h-[1.5px] flex-1 bg-[#B1B1B2]/70" />
                </div>

                {/* Google OAuth Pill CTA */}
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || !turnstileToken}
                  className="flex h-[54px] w-full items-center justify-center gap-3 rounded-full border-[1.5px] border-[#C8C8CA] bg-white/95 px-6 text-[15px] font-medium text-[#232424] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 hover:bg-white hover:shadow-[0_3px_10px_rgba(0,0,0,0.07)] active:translate-y-[1px] disabled:opacity-60 cursor-pointer"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <svg
                      className="h-[18px] w-[18px] shrink-0"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  )}
                  <span>
                    {googleLoading
                      ? "Redirecting to Google..."
                      : "Sign in with Google"}
                  </span>
                </button>

                {/* Switch Login / Signup */}
                <p className="pt-2 text-center text-[14px] text-[#0A0A0A]">
                  {mode === "login" ? (
                    <>
                      Don&rsquo;t have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("signup")}
                        className="font-bold text-black underline decoration-2 underline-offset-[3px] hover:text-[#0090D0] cursor-pointer"
                      >
                        Create Account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="font-bold text-black underline decoration-2 underline-offset-[3px] hover:text-[#0090D0] cursor-pointer"
                      >
                        Log in
                      </button>
                    </>
                  )}
                </p>
              </form>
            )}

            {/* MODE: VERIFY EMAIL (6-digit OTP + Link + Resend) */}
            {mode === "verify" && (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={8}
                  aria-label="Email verification code"
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Enter 6-digit code"
                  className="h-[54px] w-full rounded-[12px] border border-[#ACACAE] bg-[#FAFAFA] px-4 text-center font-mono text-xl tracking-[0.35em] text-[#0B0F14] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-[#606060] focus:border-[#0090D0] focus:bg-white focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={loading || otpCode.length < 6}
                  className="flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#0090D0] px-6 text-[15px] font-medium text-white transition hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MailCheck className="h-4 w-4" strokeWidth={1.75} />
                  )}
                  <span>
                    {loading ? "Verifying..." : "Verify Email & Continue"}
                  </span>
                </button>

                <div className="pt-2">
                  <TurnstileWidget
                    key={turnstileKey}
                    onVerify={handleTurnstileVerify}
                    onExpire={handleTurnstileExpire}
                    theme="light"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendBusy || !turnstileToken}
                  className="flex w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-700 hover:text-[#0090D0] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${resendBusy ? "animate-spin" : ""}`}
                  />
                  <span>
                    {resendBusy
                      ? "Sending new email..."
                      : "Didn't receive the email? Resend verification"}
                  </span>
                </button>
              </form>
            )}

            {/* MODE: FORGOT PASSWORD */}
            {mode === "forgot" && (
              <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  aria-label="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="h-[52px] w-full rounded-[12px] border border-[#ACACAE] bg-[#FAFAFA] px-4 text-[16px] text-[#0B0F14] placeholder:text-[#606060] focus:border-[#0090D0] focus:bg-white focus:outline-none sm:text-[15px]"
                />

                <TurnstileWidget
                  key={turnstileKey}
                  onVerify={handleTurnstileVerify}
                  onExpire={handleTurnstileExpire}
                  theme="light"
                />

                <button
                  type="submit"
                  disabled={loading || !turnstileToken}
                  className="flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#0B0F14] px-6 text-[15px] font-medium text-white transition hover:bg-[#16202A] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>Send Reset Link</span>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Footer Links */}
          <div
            ref={footerRef}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 text-xs text-slate-600"
          >
            <span className="font-medium text-slate-600">
              © {new Date().getFullYear()} Tech Titans Pakistan
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/terms"
                className="font-semibold text-slate-800 underline decoration-slate-400 underline-offset-4 hover:text-[#0090D0]"
              >
                Terms
              </Link>
              <Link
                href="/privacy"
                className="font-semibold text-slate-800 underline decoration-slate-400 underline-offset-4 hover:text-[#0090D0]"
              >
                Privacy
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
