"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Loader2, Send } from "lucide-react";
import { formatKarachiDateTime } from "@/lib/utils";

export interface StudentAssignmentItem {
  id: string;
  title: string;
  instructions: string;
  due_at: string;
  max_marks: number;
  allow_resubmit: boolean;
  cohort_name: string;
  submission: {
    id: string;
    body: string | null;
    status: string;
    marks: number | null;
    feedback: string | null;
    submitted_at: string;
  } | null;
}

export function AssignmentSubmissionList({
  assignments,
}: {
  assignments: StudentAssignmentItem[];
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSubmit(assignmentId: string) {
    const text = (drafts[assignmentId] ?? "").trim();
    if (!text) return;
    setBusyId(assignmentId);
    setMsg(null);
    try {
      const res = await fetch("/api/student/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignment_id: assignmentId, body: text }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (res.ok) {
        setMsg("Submission recorded!");
        setDrafts((d) => ({ ...d, [assignmentId]: "" }));
        router.refresh();
      } else {
        setMsg(json.error?.message ?? "Submission failed.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {assignments.map((a) => {
        const sub = a.submission;
        const canSubmit = !sub || a.allow_resubmit;
        return (
          <article
            key={a.id}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#0090D0]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0090D0]">
                  {a.cohort_name} · Max {a.max_marks} marks
                </span>
                <h2 className="mt-2 text-lg font-semibold text-[#0B0F14]">
                  {a.title}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  Due {formatKarachiDateTime(a.due_at)} (PKT)
                </p>
              </div>

              <span className="rounded-full bg-[#17996A]/10 px-3 py-1 text-xs font-semibold capitalize text-[#106E4D]">
                {sub ? sub.status : "Not submitted"}
              </span>
            </div>

            {a.instructions && (
              <p className="text-sm leading-relaxed text-slate-700">
                {a.instructions}
              </p>
            )}

            {sub && (
              <div className="rounded-2xl border border-slate-200 bg-[#F7F7F7] p-4 text-xs space-y-1.5">
                <p className="font-semibold text-[#0B0F14]">
                  Your Latest Submission ({formatKarachiDateTime(sub.submitted_at)})
                </p>
                {sub.body && <p className="text-slate-700">{sub.body}</p>}
                {sub.marks !== null && (
                  <p className="pt-1 font-semibold text-[#17996A]">
                    Grade: {sub.marks} / {a.max_marks}
                    {sub.feedback ? ` — Feedback: ${sub.feedback}` : ""}
                  </p>
                )}
              </div>
            )}

            {canSubmit && (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <textarea
                  rows={3}
                  value={drafts[a.id] ?? ""}
                  onChange={(e) =>
                    setDrafts({ ...drafts, [a.id]: e.target.value })
                  }
                  placeholder="Write your solution, repository URL, or document link..."
                  className="w-full rounded-xl border border-slate-300 bg-[#FAFAFA] p-3 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busyId === a.id || !(drafts[a.id] ?? "").trim()}
                  onClick={() => handleSubmit(a.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#007BB3] disabled:opacity-50 cursor-pointer"
                >
                  {busyId === a.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>{sub ? "Resubmit Work" : "Submit Assignment"}</span>
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
