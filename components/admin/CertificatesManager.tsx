"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { formatKarachiDate } from "@/lib/utils";

interface OptionItem {
  id: string;
  label: string;
}

interface CertRow {
  id: string;
  code: string;
  student_name: string;
  student_code: string | null;
  course_title: string;
  issued_at: string;
  revoked_at: string | null;
}

export function CertificatesManager({
  students,
  cohorts,
  certificates,
}: {
  students: OptionItem[];
  cohorts: OptionItem[];
  certificates: CertRow[];
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: studentId, cohort_id: cohortId }),
      });
      const json = (await res.json()) as {
        certificate?: { code: string };
        error?: { message?: string };
      };
      if (res.ok) {
        setMsg(
          `Certificate ${json.certificate?.code ?? ""} issued and student notified!`
        );
        router.refresh();
      } else {
        setMsg(json.error?.message ?? "Failed to issue certificate.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleRevoke(id: string, revoke: boolean) {
    await fetch("/api/admin/certificates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        revoke,
        reason: revoke ? "Revoked by Admin" : undefined,
      }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      <form
        onSubmit={handleIssue}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[#0090D0]" />
          <h2 className="text-base font-semibold">
            Issue Verified Tech Titans Certificate
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            Student
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
            >
              {students.length === 0 ? (
                <option value="">No active students yet</option>
              ) : (
                students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Completed Cohort
            <select
              value={cohortId}
              onChange={(e) => setCohortId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
            >
              {cohorts.length === 0 ? (
                <option value="">No cohorts created yet</option>
              ) : (
                cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))
              )}
            </select>
          </label>
        </div>

        <button
          type="submit"
          disabled={busy || students.length === 0 || cohorts.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] disabled:opacity-50 cursor-pointer"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Issue Certificate &amp; Generate Verification Code</span>
        </button>
      </form>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-5 py-3 font-medium">Code</th>
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="px-5 py-3 font-medium">Program</th>
                <th className="px-5 py-3 font-medium">Issued</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {certificates.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0090D0]">
                    <Link
                      href={`/verify/${c.code}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      {c.code}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    {c.student_name}{" "}
                    <span className="font-mono text-xs text-slate-400">
                      ({c.student_code ?? "—"})
                    </span>
                  </td>
                  <td className="px-5 py-3.5">{c.course_title}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {formatKarachiDate(c.issued_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {c.revoked_at ? (
                      <button
                        type="button"
                        onClick={() => toggleRevoke(c.id, false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#17996A]/10 px-2.5 py-1 text-xs font-semibold text-[#106E4D] cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reinstate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleRevoke(c.id, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#C53030]/10 px-2.5 py-1 text-xs font-semibold text-[#C53030] cursor-pointer"
                      >
                        <XCircle className="h-3 w-3" />
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {certificates.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    No certificates issued yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
