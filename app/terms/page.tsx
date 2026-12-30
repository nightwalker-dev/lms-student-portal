import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";

export default function TermsPage() {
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
          Terms of Use
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Tech Titans Pakistan · Student Portal (TTSP)
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-semibold text-[#0B0F14]">
              1. Portal Access & Student ID
            </h2>
            <p className="mt-1.5">
              Access to the Tech Titans Student Portal is granted to invited and
              approved students, instructors, and staff. Your permanent Student
              ID (<code className="font-mono text-xs">TTP-YY-NNNN</code>) is
              personal and non-transferable.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#0B0F14]">
              2. Course Materials & Academic Integrity
            </h2>
            <p className="mt-1.5">
              Slides, documents, and recordings provided inside the portal are
              for enrolled students only and may not be redistributed without
              written permission from Tech Titans Pakistan.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#0B0F14]">
              3. Certificates
            </h2>
            <p className="mt-1.5">
              Certificates are issued upon meeting course attendance, progress,
              and assessment requirements, and may be verified publicly using
              their unique verification code.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
