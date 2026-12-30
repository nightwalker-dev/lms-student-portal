"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";

export default function OnboardingPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          city,
          accepted_terms: acceptedTerms,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: { message: string };
      };
      if (!res.ok) {
        setError(json.error?.message ?? "Could not save onboarding details.");
        setBusy(false);
        return;
      }
      router.replace("/app");
      router.refresh();
    } catch {
      setError("Network error while saving profile.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <TechTitansLogo showTagline className="mb-6" />

        <h1 className="text-2xl font-semibold tracking-tight text-[#0B0F14]">
          Complete Your Student Profile
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Confirm your details before entering your Tech Titans Student Portal.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="full_name"
              className="block text-xs font-medium text-slate-700"
            >
              Full Name (as it should appear on certificates)
            </label>
            <input
              id="full_name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ayesha Khan"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="phone"
                className="block text-xs font-medium text-slate-700"
              >
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="city"
                className="block text-xs font-medium text-slate-700"
              >
                City
              </label>
              <input
                id="city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore / Karachi / Islamabad"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F7F7F7]/70 p-3.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0090D0]"
            />
            <span>
              I agree to the Tech Titans Pakistan{" "}
              <Link href="/terms" className="text-[#0090D0] underline">
                Terms of Use
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-[#0090D0] underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {error && (
            <p className="rounded-xl bg-[#C53030]/10 px-3.5 py-2.5 text-xs font-medium text-[#C53030]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0090D0] py-3 text-sm font-medium text-white transition hover:bg-[#007BB3] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>{busy ? "Saving profile..." : "Enter Student Portal"}</span>
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#17996A]" />
            <span>Your permanent Student ID is locked to your account.</span>
          </p>
        </form>
      </div>
    </main>
  );
}
