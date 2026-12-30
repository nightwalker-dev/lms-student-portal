import Link from "next/link";
import { Award, CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatKarachiDate } from "@/lib/utils";
import { PortalShell } from "@/components/layout/PortalShell";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";

export default async function CertificatesPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const { data: certs } = await supabase
    .from("certificates")
    .select("id, code, issued_at, revoked_at, courses(title), cohorts(name)")
    .eq("student_id", profile.id)
    .is("deleted_at", null)
    .order("issued_at", { ascending: false });

  const list = certs ?? [];

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/certificates"
      title="Certificates"
      subtitle="Verified Tech Titans Pakistan completion certificates linked permanently to your Student ID."
    >
      {list.length === 0 ? (
        <EmptyStateCard
          icon={Award}
          badge="Publicly Verifiable"
          title="No certificates issued yet"
          description="Once you satisfy your cohort's attendance, progress, and assessment criteria and an administrator approves issuance, your verified credential and public verification link appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {list.map((c) => {
            const course = Array.isArray(c.courses) ? c.courses[0] : c.courses;
            const cohort = Array.isArray(c.cohorts) ? c.cohorts[0] : c.cohorts;
            const valid = !c.revoked_at;
            return (
              <article
                key={c.id}
                className="relative overflow-hidden rounded-3xl border-2 border-[#0090D0]/25 bg-white p-6 shadow-sm print:border-black"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <TechTitansLogo size="sm" />
                  <span
                    className={
                      valid
                        ? "inline-flex items-center gap-1 rounded-full bg-[#17996A]/10 px-3 py-1 text-xs font-semibold text-[#106E4D]"
                        : "inline-flex items-center gap-1 rounded-full bg-[#C53030]/10 px-3 py-1 text-xs font-semibold text-[#C53030]"
                    }
                  >
                    {valid ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified Credential
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        Revoked
                      </>
                    )}
                  </span>
                </div>

                <div className="mt-5 space-y-2">
                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Certificate of Completion
                  </p>
                  <h2 className="text-xl font-semibold text-[#0090D0]">
                    {course?.title ?? "Tech Titans Program"}
                  </h2>
                  <p className="text-sm text-slate-700">
                    Awarded to{" "}
                    <strong className="text-[#0B0F14]">
                      {profile.full_name || profile.email}
                    </strong>{" "}
                    ({profile.student_code ?? "ID"}) ·{" "}
                    {cohort?.name ?? "Cohort"}
                  </p>
                  <p className="text-xs text-slate-500">
                    Issued {formatKarachiDate(c.issued_at)} · Verification Code:{" "}
                    <span className="font-mono font-semibold text-[#0B0F14]">
                      {c.code}
                    </span>
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <Link
                    href={`/verify/${c.code}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0090D0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#007BB3]"
                  >
                    <span>Public Verification Page</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PortalShell>
  );
}
