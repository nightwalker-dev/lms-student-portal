import Link from "next/link";
import { Award, CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatKarachiDate } from "@/lib/utils";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";

interface VerifyResult {
  code: string;
  student_name: string;
  student_code: string | null;
  course_title: string;
  issued_at: string;
  is_valid: boolean;
}

export default async function CertificateVerifyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const supabase = await createServerSupabase();

  const { data } = await supabase.rpc("verify_certificate", {
    p_code: code,
  });

  const record: VerifyResult | null =
    Array.isArray(data) && data.length > 0 ? (data[0] as VerifyResult) : null;

  return (
    <main className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <TechTitansLogo showTagline />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0090D0] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Portal
          </Link>
        </div>

        <div className="mt-8">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <Award className="h-4 w-4 text-[#0090D0]" strokeWidth={1.75} />
            <span>Certificate Verification</span>
          </div>

          {!record ? (
            <div className="mt-4 rounded-2xl border border-[#C53030]/20 bg-[#C53030]/5 p-5">
              <div className="flex items-center gap-2.5 text-[#C53030] font-semibold">
                <XCircle className="h-5 w-5" strokeWidth={1.75} />
                <span>Certificate Not Found</span>
              </div>
              <p className="mt-2 text-sm text-slate-700">
                No valid Tech Titans Pakistan certificate matches code{" "}
                <span className="font-mono font-semibold">{code}</span>.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              <div
                className={
                  record.is_valid
                    ? "inline-flex items-center gap-2 rounded-full bg-[#17996A]/10 px-3.5 py-1.5 text-xs font-semibold text-[#106E4D]"
                    : "inline-flex items-center gap-2 rounded-full bg-[#C53030]/10 px-3.5 py-1.5 text-xs font-semibold text-[#C53030]"
                }
              >
                {record.is_valid ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    <span>Verified Valid Certificate</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" strokeWidth={1.75} />
                    <span>Revoked Certificate</span>
                  </>
                )}
              </div>

              <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-[#F7F7F7]/60 p-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Recipient</dt>
                  <dd className="mt-1 text-base font-semibold text-[#0B0F14]">
                    {record.student_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Student ID</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-[#0B0F14]">
                    {record.student_code ?? "Unassigned"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">Program</dt>
                  <dd className="mt-1 text-base font-semibold text-[#0090D0]">
                    {record.course_title}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Issued Date</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-800">
                    {formatKarachiDate(record.issued_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Verification Code</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-slate-800">
                    {record.code}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
