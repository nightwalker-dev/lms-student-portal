"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  GraduationCap,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatKarachiDateTime } from "@/lib/utils";

interface CohortItem {
  id: string;
  name: string;
  course_title: string;
}

interface SessionItem {
  id: string;
  title: string;
  starts_at: string;
  mode: string;
  cohort_name: string;
}

interface StudentItem {
  id: string;
  label: string;
}

interface SubmissionItem {
  id: string;
  student_name: string;
  assignment_title: string;
  max_marks: number;
  body: string | null;
  status: string;
  marks: number | null;
}

export function TeacherWorkspace({
  cohorts,
  sessions,
  students,
  submissions,
}: {
  cohorts: CohortItem[];
  sessions: SessionItem[];
  students: StudentItem[];
  submissions: SubmissionItem[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "sessions" | "attendance" | "assignments" | "grades"
  >("sessions");

  const [sessionList, setSessionList] = useState<SessionItem[]>(sessions);
  const [cohortId, setCohortId] = useState(cohorts[0]?.id ?? "");
  const [sessTitle, setSessTitle] = useState("");
  const [sessStart, setSessStart] = useState("");
  const [sessMode, setSessMode] = useState<"online" | "onsite">("online");
  const [sessUrl, setSessUrl] = useState("");

  const [attSessionId, setAttSessionId] = useState(sessions[0]?.id ?? "");
  const [attStudentId, setAttStudentId] = useState(students[0]?.id ?? "");
  const [attStatus, setAttStatus] = useState<
    "present" | "late" | "excused" | "absent"
  >("present");
  const [attReason, setAttReason] = useState("");

  const [asgTitle, setAsgTitle] = useState("");
  const [asgInstructions, setAsgInstructions] = useState("");
  const [asgDue, setAsgDue] = useState("");
  const [asgMax, setAsgMax] = useState("100");

  const [gradeMarks, setGradeMarks] = useState<Record<string, string>>({});
  const [gradeFeedback, setGradeFeedback] = useState<Record<string, string>>({});

  const [examTitle, setExamTitle] = useState("");
  const [examType, setExamType] = useState<"quiz" | "test" | "project" | "final">("quiz");
  const [examStudentId, setExamStudentId] = useState(students[0]?.id ?? "");
  const [examMarks, setExamMarks] = useState("85");
  const [examMax, setExamMax] = useState("100");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/teach/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cohort_id: cohortId,
          title: sessTitle,
          starts_at: sessStart,
          mode: sessMode,
          meeting_url: sessUrl || null,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Failed to schedule session.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: "Class session scheduled and students notified!",
        });
        setSessTitle("");
        setSessUrl("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function markAttendance(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/teach/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: attSessionId,
          student_id: attStudentId,
          status: attStatus,
          reason: attReason || undefined,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Failed to mark attendance.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: `Attendance recorded (${attStatus.toUpperCase()}) and audit-logged.`,
        });
        setAttReason("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function createAssignment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/teach/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cohort_id: cohortId,
          title: asgTitle,
          instructions: asgInstructions,
          due_at: asgDue,
          max_marks: Number(asgMax) || 100,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Failed to create assignment.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: "Assignment published and students notified!",
        });
        setAsgTitle("");
        setAsgInstructions("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function gradeSubmission(subId: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/teach/assignments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission_id: subId,
          marks: Number(gradeMarks[subId] ?? 0),
          feedback: gradeFeedback[subId] || undefined,
        }),
      });
      if (res.ok) {
        setFeedback({
          type: "ok",
          text: "Submission graded and student notified!",
        });
        router.refresh();
      } else {
        const j = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        setFeedback({
          type: "err",
          text: j.error?.message ?? "Could not grade submission.",
        });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error grading submission." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteScheduledSession(sessionId: string) {
    setFeedback(null);
    const prev = sessionList;
    setSessionList((curr) => curr.filter((s) => s.id !== sessionId));
    window.dispatchEvent(new CustomEvent("ttsp:sound", { detail: "delete" }));
    try {
      const res = await fetch("/api/teach/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: sessionId }),
      });
      if (!res.ok) {
        setSessionList(prev);
        setFeedback({
          type: "err",
          text: "Could not delete scheduled session.",
        });
      } else {
        setFeedback({ type: "ok", text: "Session cancelled and removed." });
        router.refresh();
      }
    } catch {
      setSessionList(prev);
      setFeedback({ type: "err", text: "Network error removing session." });
    }
  }

  async function publishGrade(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/teach/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cohort_id: cohortId,
          title: examTitle,
          type: examType,
          student_id: examStudentId,
          marks: Number(examMarks) || 0,
          max_marks: Number(examMax) || 100,
          published: true,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Failed to publish grade.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: "Assessment grade published and student notified!",
        });
        setExamTitle("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 3D Cyber & AI Studio Visual Hero */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-[#07111C] text-white shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 lg:col-span-7">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-200">
              <Sparkles className="h-3 w-3 text-emerald-300" />
              Tech Titans Faculty Studio · PKT Live
            </span>
            <h2 className="mt-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
              Run Cohorts, Mark Audit-Logged Attendance &amp; Publish Grades
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Every scheduled class session, assignment, attendance correction,
              and published assessment notifies your enrolled cohort students
              instantly in real time.
            </p>
          </div>
          <div className="relative min-h-[170px] lg:col-span-5">
            <Image
              src="/campus/cyber-ai-lab-3d.jpg"
              alt="Tech Titans Cyber & AI Learning Lab 3D Render"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#07111C] via-[#07111C]/25 to-transparent"
            />
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={
            feedback.type === "ok"
              ? "flex items-center gap-2 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]"
              : "flex items-center gap-2 rounded-2xl border border-[#C53030]/25 bg-[#C53030]/8 px-4 py-3 text-sm text-[#C53030]"
          }
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "sessions" as const, label: "1. Schedule Classes", icon: CalendarPlus },
          { id: "attendance" as const, label: "2. Mark Attendance", icon: ClipboardCheck },
          { id: "assignments" as const, label: "3. Assignments & Grading", icon: FilePlus2 },
          { id: "grades" as const, label: "4. Publish Grades", icon: GraduationCap },
        ].map((t) => {
          const Icon = t.icon;
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                on
                  ? "bg-[#0090D0] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {cohorts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          No cohorts exist yet. Create a cohort and assign yourself or a teacher
          in <strong>Admin → Cohorts &amp; Enrollments (/admin/cohorts)</strong>.
        </div>
      ) : (
        <>
          {tab === "sessions" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form
                onSubmit={createSession}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
              >
                <h2 className="text-base font-semibold">Schedule Class Session</h2>
                <label className="block text-xs font-medium text-slate-700">
                  Cohort
                  <select
                    value={cohortId}
                    onChange={(e) => setCohortId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  >
                    {cohorts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.course_title})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Session Topic
                  <input
                    type="text"
                    required
                    value={sessTitle}
                    onChange={(e) => setSessTitle(e.target.value)}
                    placeholder="e.g. Module 1 — Threat Modeling Live Lab"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Date &amp; Time
                    <input
                      type="datetime-local"
                      required
                      value={sessStart}
                      onChange={(e) => setSessStart(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Mode
                    <select
                      value={sessMode}
                      onChange={(e) =>
                        setSessMode(e.target.value as "online" | "onsite")
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                    >
                      <option value="online">Online (Zoom / Meet)</option>
                      <option value="onsite">Onsite Campus</option>
                    </select>
                  </label>
                </div>

                {sessMode === "online" && (
                  <label className="block text-xs font-medium text-slate-700">
                    Meeting Link (optional)
                    <input
                      type="url"
                      value={sessUrl}
                      onChange={(e) => setSessUrl(e.target.value)}
                      placeholder="https://meet.google.com/..."
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Schedule Session</span>
                </button>
              </form>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold">
                  Scheduled Sessions ({sessionList.length})
                </h2>
                <ul className="mt-4 divide-y divide-slate-100">
                  {sessionList.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {s.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {s.cohort_name} · {formatKarachiDateTime(s.starts_at)}{" "}
                          · <span className="capitalize">{s.mode}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        data-sound="delete"
                        onClick={() => void deleteScheduledSession(s.id)}
                        title="Cancel & delete session"
                        aria-label={`Delete session ${s.title}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                  {sessionList.length === 0 && (
                    <li className="py-6 text-xs text-slate-500">
                      No sessions scheduled yet.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          )}

          {tab === "attendance" && (
            <form
              onSubmit={markAttendance}
              className="max-w-xl rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
            >
              <h2 className="text-base font-semibold">
                Mark or Correct Session Attendance (Audit-Logged)
              </h2>

              <label className="block text-xs font-medium text-slate-700">
                Session
                <select
                  value={attSessionId}
                  onChange={(e) => setAttSessionId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                >
                  {sessions.length === 0 ? (
                    <option value="">Schedule a session first</option>
                  ) : (
                    sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.cohort_name})
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Student
                <select
                  value={attStudentId}
                  onChange={(e) => setAttStudentId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                >
                  {students.length === 0 ? (
                    <option value="">No active students</option>
                  ) : (
                    students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <div className="flex flex-wrap gap-2">
                {(["present", "late", "excused", "absent"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAttStatus(st)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold capitalize cursor-pointer ${
                        attStatus === st
                          ? "bg-[#17996A] text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <label className="block text-xs font-medium text-slate-700">
                Reason / Note (required for corrections)
                <input
                  type="text"
                  value={attReason}
                  onChange={(e) => setAttReason(e.target.value)}
                  placeholder="Optional note or correction reason"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                />
              </label>

              <button
                type="submit"
                disabled={busy || sessions.length === 0 || students.length === 0}
                className="rounded-xl bg-[#17996A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#106E4D] disabled:opacity-50 cursor-pointer"
              >
                Save Attendance
              </button>
            </form>
          )}

          {tab === "assignments" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form
                onSubmit={createAssignment}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
              >
                <h2 className="text-base font-semibold">Publish Assignment</h2>
                <label className="block text-xs font-medium text-slate-700">
                  Cohort
                  <select
                    value={cohortId}
                    onChange={(e) => setCohortId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  >
                    {cohorts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Assignment Title
                  <input
                    type="text"
                    required
                    value={asgTitle}
                    onChange={(e) => setAsgTitle(e.target.value)}
                    placeholder="e.g. Lab 01 — Security Headers Audit"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Instructions
                  <textarea
                    rows={3}
                    value={asgInstructions}
                    onChange={(e) => setAsgInstructions(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Due Date &amp; Time
                    <input
                      type="datetime-local"
                      required
                      value={asgDue}
                      onChange={(e) => setAsgDue(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Max Marks
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={asgMax}
                      onChange={(e) => setAsgMax(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] cursor-pointer"
                >
                  Publish Assignment
                </button>
              </form>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
                <h2 className="text-base font-semibold">
                  Student Submissions ({submissions.length})
                </h2>
                {submissions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No student submissions yet.
                  </p>
                ) : (
                  submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-2xl border border-slate-200 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">
                          {sub.assignment_title}
                        </p>
                        <span className="text-xs font-semibold capitalize text-[#0090D0]">
                          {sub.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        By {sub.student_name}
                      </p>
                      {sub.body && (
                        <p className="rounded-xl bg-[#F7F7F7] p-2.5 text-xs">
                          {sub.body}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="number"
                          min={0}
                          max={sub.max_marks}
                          placeholder={`Marks / ${sub.max_marks}`}
                          value={
                            gradeMarks[sub.id] ??
                            (sub.marks !== null ? String(sub.marks) : "")
                          }
                          onChange={(e) =>
                            setGradeMarks({
                              ...gradeMarks,
                              [sub.id]: e.target.value,
                            })
                          }
                          className="w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Feedback"
                          value={gradeFeedback[sub.id] ?? ""}
                          onChange={(e) =>
                            setGradeFeedback({
                              ...gradeFeedback,
                              [sub.id]: e.target.value,
                            })
                          }
                          className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => gradeSubmission(sub.id)}
                          className="rounded-lg bg-[#17996A] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          Grade
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === "grades" && (
            <form
              onSubmit={publishGrade}
              className="max-w-xl rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
            >
              <h2 className="text-base font-semibold">
                Record &amp; Publish Assessment Result
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Cohort
                  <select
                    value={cohortId}
                    onChange={(e) => setCohortId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  >
                    {cohorts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Assessment Type
                  <select
                    value={examType}
                    onChange={(e) =>
                      setExamType(
                        e.target.value as "quiz" | "test" | "project" | "final"
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  >
                    <option value="quiz">Quiz</option>
                    <option value="test">Test</option>
                    <option value="project">Project</option>
                    <option value="final">Final Exam</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs font-medium text-slate-700">
                Assessment Title
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="e.g. Midterm Practical Exam"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Student
                <select
                  value={examStudentId}
                  onChange={(e) => setExamStudentId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700">
                  Marks Earned
                  <input
                    type="number"
                    min={0}
                    value={examMarks}
                    onChange={(e) => setExamMarks(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Max Marks
                  <input
                    type="number"
                    min={1}
                    value={examMax}
                    onChange={(e) => setExamMax(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busy || students.length === 0}
                className="rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] disabled:opacity-50 cursor-pointer"
              >
                Publish Grade
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
