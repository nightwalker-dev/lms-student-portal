import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#F7F7F7] px-6 py-12">
      <article className="mx-auto max-w-3xl rounded-3xl border border-slate-200/80 bg-white p-8 sm:p-10 shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <TechTitansLogo showTagline />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0090D0] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Back
          </Link>
        </div>

        <h1 className="mt-8 text-3xl font-semibold tracking-tight text-[#0B0F14]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Tech Titans Pakistan · Student Portal (TTSP)
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-semibold text-[#0B0F14]">
              1. Data We Collect
            </h2>
            <p className="mt-1.5">
              We collect only the information required to run your learning
              journey: your Google account email, name, phone number, city,
              optional profile picture, cohort enrollments, attendance records,
              assignments, grades, and issued certificates. Passwords are never
              stored by Tech Titans.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#0B0F14]">
              2. Strict Access Isolation
            </h2>
            <p className="mt-1.5">
              Every record is protected by database-level Row-Level Security
              (RLS). Students can view only their own records; teachers can
              access only their assigned cohorts; administrators operate under
              an append-only audit trail.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#0B0F14]">
              3. Data Export & Deletion
            </h2>
            <p className="mt-1.5">
              You may request an export of your personal data or request account
              deletion directly from Settings inside the portal.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
