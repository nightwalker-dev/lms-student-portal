"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must be at least 8 characters with at least one letter and one number.");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createBrowserSupabase();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        setBusy(false);
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.replace("/");
        router.refresh();
      }, 1500);
    } catch {
      setError("Unable to update password. Please open the reset link again.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <TechTitansLogo size="sm" />
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0090D0] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Sign in
          </Link>
        </div>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-[#0B0F14]">
          Set New Password
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Choose a strong password (minimum 8 characters, letters &amp; numbers).
        </p>

        {done ? (
          <div className="mt-6 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 p-5 text-sm text-[#106E4D]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              <span>Password updated successfully</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-700">
              Redirecting you to the Tech Titans Student Portal...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="relative">
              <label htmlFor="new_pw" className="block text-xs font-medium text-slate-700">
                New Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="new_pw"
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 pr-10 text-base text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm_pw" className="block text-xs font-medium text-slate-700">
                Confirm New Password
              </label>
              <input
                id="confirm_pw"
                type={showPw ? "text" : "password"}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-base text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-[#C53030]/10 px-3.5 py-2.5 text-xs font-medium text-[#C53030]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0B0F14] py-3 text-sm font-medium text-white transition hover:bg-[#16202A] disabled:opacity-60 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>{busy ? "Updating..." : "Update Password"}</span>
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
