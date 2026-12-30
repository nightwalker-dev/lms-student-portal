"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Layers,
  Loader2,
  Pencil,
  Trash2,
  UserCheck,
} from "lucide-react";

interface OptionItem {
  id: string;
  label: string;
}

interface CohortRow {
  id: string;
  name: string;
  course_title: string;
  start_date: string;
  end_date: string;
  capacity: number;
  status: string;
}

interface EnrollmentRow {
  id: string;
  student_name: string;
  student_code: string | null;
  cohort_name: string;
  status: string;
}

export function CohortsEnrollmentsManager({
  courses,
  cohorts: initialCohorts,
  students,
  teachers,
  enrollments: initialEnrollments,
}: {
  courses: OptionItem[];
  cohorts: CohortRow[];
  students: OptionItem[];
  teachers: OptionItem[];
  enrollments: EnrollmentRow[];
}) {
  const router = useRouter();
  const [cohorts, setCohorts] = useState<CohortRow[]>(initialCohorts);
  const [enrollments, setEnrollments] =
    useState<EnrollmentRow[]>(initialEnrollments);

  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("2027-01-15");
  const [endDate, setEndDate] = useState("2027-04-15");
  const [capacity, setCapacity] = useState("50");

  const [editingCohortId, setEditingCohortId] = useState<string | null>(null);
  const [editCohortName, setEditCohortName] = useState("");
  const [editCohortCap, setEditCohortCap] = useState("50");

  const [enrollKind, setEnrollKind] = useState<"student" | "teacher">("student");
  const [selectedUserId, setSelectedUserId] = useState(students[0]?.id ?? "");
  const [selectedCohortId, setSelectedCohortId] = useState(
    initialCohorts[0]?.id ?? ""
  );

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleCreateCohort(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/cohorts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_id: courseId,
          name,
          start_date: startDate,
          end_date: endDate,
          capacity: Number(capacity) || 50,
        }),
      });
      const json = (await res.json()) as {
        cohort?: {
          id: string;
          name: string;
          start_date: string;
          end_date: string;
          capacity: number;
          status: string;
        };
        error?: { message?: string };
      };
      if (!res.ok || !json.cohort) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not create cohort.",
        });
      } else {
        const cLabel =
          courses.find((c) => c.id === courseId)?.label ?? "Course";
        setCohorts((prev) => [
          {
            ...json.cohort!,
            course_title: cLabel,
          },
          ...prev,
        ]);
        setFeedback({ type: "ok", text: `Cohort "${name}" saved to database.` });
        setName("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveCohortEdit(id: string) {
    if (!editCohortName.trim()) return;
    const prev = cohorts;
    const capNum = Number(editCohortCap) || 50;
    setCohorts((list) =>
      list.map((c) =>
        c.id === id
          ? { ...c, name: editCohortName.trim(), capacity: capNum }
          : c
      )
    );
    setEditingCohortId(null);
    const res = await fetch("/api/admin/cohorts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        name: editCohortName.trim(),
        capacity: capNum,
      }),
    });
    if (!res.ok) {
      setCohorts(prev);
      setFeedback({ type: "err", text: "Could not update cohort." });
    } else {
      setFeedback({ type: "ok", text: "Cohort updated in database." });
      router.refresh();
    }
  }

  async function handleDeleteCohort(c: CohortRow) {
    const prev = cohorts;
    setCohorts((list) => list.filter((x) => x.id !== c.id));
    const res = await fetch("/api/admin/cohorts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id }),
    });
    if (!res.ok) {
      setCohorts(prev);
      setFeedback({ type: "err", text: "Could not delete cohort." });
    } else {
      setFeedback({
        type: "ok",
        text: `Cohort "${c.name}" deleted from database.`,
      });
      router.refresh();
    }
  }

  async function handleRemoveEnrollment(en: EnrollmentRow) {
    const prev = enrollments;
    setEnrollments((list) => list.filter((x) => x.id !== en.id));
    const res = await fetch("/api/admin/enrollments", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: en.id }),
    });
    if (!res.ok) {
      setEnrollments(prev);
      setFeedback({ type: "err", text: "Could not remove enrollment." });
    } else {
      setFeedback({
        type: "ok",
        text: `Removed ${en.student_name} from ${en.cohort_name}.`,
      });
      router.refresh();
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId || !selectedCohortId) {
      setFeedback({ type: "err", text: "Select both a user and a cohort." });
      return;
    }
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: enrollKind,
          user_id: selectedUserId,
          cohort_id: selectedCohortId,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not assign user.",
        });
      } else {
        setFeedback({
          type: "ok",
          text:
            enrollKind === "student"
              ? "Student enrolled and notified via Notification Bell."
              : "Teacher assigned to cohort and notified.",
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const targetPool = enrollKind === "student" ? students : teachers;

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Create Cohort */}
        <form
          onSubmit={handleCreateCohort}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#0090D0]" />
            <h2 className="text-base font-semibold text-[#0B0F14]">
              Create Cohort / Batch
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              Course
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Cohort Name
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. CyberSec – Batch 01"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Start Date
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              End Date
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-700">
            Capacity
            <input
              type="number"
              min={1}
              max={500}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="mt-1 w-32 rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm ml-2"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Create Cohort</span>
          </button>
        </form>

        {/* Enroll Student / Assign Teacher */}
        <form
          onSubmit={handleAssign}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[#17996A]" />
            <h2 className="text-base font-semibold text-[#0B0F14]">
              Enroll Student or Assign Instructor
            </h2>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEnrollKind("student");
                setSelectedUserId(students[0]?.id ?? "");
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                enrollKind === "student"
                  ? "bg-[#0090D0] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              Enroll Student ({students.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setEnrollKind("teacher");
                setSelectedUserId(teachers[0]?.id ?? "");
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                enrollKind === "teacher"
                  ? "bg-[#17996A] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              Assign Teacher ({teachers.length})
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <label className="block text-xs font-medium text-slate-700">
              {enrollKind === "student" ? "Select Student" : "Select Teacher"}
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              >
                {targetPool.length === 0 ? (
                  <option value="">
                    No active {enrollKind}s yet — create one in Users &amp; Roles
                  </option>
                ) : (
                  targetPool.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Target Cohort
              <select
                value={selectedCohortId}
                onChange={(e) => setSelectedCohortId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              >
                {cohorts.length === 0 ? (
                  <option value="">Create a cohort first</option>
                ) : (
                  cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.course_title})
                    </option>
                  ))
                )}
              </select>
            </label>
          </div>

          <button
            type="submit"
            disabled={busy || targetPool.length === 0 || cohorts.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#17996A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#106E4D] disabled:opacity-50 cursor-pointer"
          >
            <GraduationCap className="h-4 w-4" />
            <span>
              {enrollKind === "student"
                ? "Enroll Student in Cohort"
                : "Assign Teacher to Cohort"}
            </span>
          </button>
        </form>
      </div>

      {/* Cohorts List with Inline Edit & Delete */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="text-sm font-semibold text-[#0B0F14]">
            Active Cohorts ({cohorts.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-6 py-3 font-medium">Cohort</th>
                <th className="px-6 py-3 font-medium">Program</th>
                <th className="px-6 py-3 font-medium">Dates</th>
                <th className="px-6 py-3 font-medium">Capacity</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cohorts.map((c) => (
                <tr key={c.id}>
                  <td className="px-6 py-3.5 font-semibold">
                    {editingCohortId === c.id ? (
                      <input
                        type="text"
                        value={editCohortName}
                        onChange={(e) => setEditCohortName(e.target.value)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                      />
                    ) : (
                      c.name
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">
                    {c.course_title}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">
                    {c.start_date} → {c.end_date}
                  </td>
                  <td className="px-6 py-3.5 text-xs">
                    {editingCohortId === c.id ? (
                      <input
                        type="number"
                        value={editCohortCap}
                        onChange={(e) => setEditCohortCap(e.target.value)}
                        className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                      />
                    ) : (
                      c.capacity
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {editingCohortId === c.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveCohortEdit(c.id)}
                            className="rounded-lg bg-[#0090D0] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCohortId(null)}
                            className="text-xs text-slate-500 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCohortId(c.id);
                              setEditCohortName(c.name);
                              setEditCohortCap(String(c.capacity));
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0090D0] hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCohort(c)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#C53030]/20 px-2.5 py-1 text-xs font-semibold text-[#C53030] hover:bg-[#C53030]/8 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {cohorts.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    No cohorts created yet. Create your first cohort above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enrollments Table with Remove */}
      {enrollments.length > 0 && (
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          <div className="border-b border-slate-100 px-6 py-4">
            <h3 className="text-sm font-semibold text-[#0B0F14]">
              Enrolled Students ({enrollments.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                  <th className="px-6 py-3 font-medium">Student</th>
                  <th className="px-6 py-3 font-medium">ID</th>
                  <th className="px-6 py-3 font-medium">Cohort</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrollments.map((en) => (
                  <tr key={en.id}>
                    <td className="px-6 py-3 font-medium">{en.student_name}</td>
                    <td className="px-6 py-3 font-mono text-xs">
                      {en.student_code ?? "—"}
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {en.cohort_name}
                    </td>
                    <td className="px-6 py-3 capitalize text-xs font-semibold text-[#106E4D]">
                      {en.status}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveEnrollment(en)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#C53030]/20 px-2.5 py-1 text-xs font-semibold text-[#C53030] hover:bg-[#C53030]/8 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
