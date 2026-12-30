import { Calendar, FileText, Users } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import { TeacherWorkspace } from "@/components/teach/TeacherWorkspace";

export default async function TeacherDashboardPage() {
  const profile = await requireActiveProfile([
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();
  const isStaff = profile.role === "admin" || profile.role === "super_admin";

  // Staff sees all cohorts; teachers see their assigned cohorts via RLS
  const [cohortsRes, sessionsRes, studentsRes, submissionsRes] =
    await Promise.all([
      supabase
        .from("cohorts")
        .select("id, name, courses(title)")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("class_sessions")
        .select("id, title, starts_at, mode, cohorts(name)")
        .is("deleted_at", null)
        .order("starts_at", { ascending: false })
        .limit(30),
      supabase
        .from("enrollments")
        .select("student_id, profiles(id, full_name, email, student_code)")
        .is("deleted_at", null),
      supabase
        .from("submissions")
        .select(
          "id, body, status, marks, profiles(full_name, email), assignments(title, max_marks)"
        )
        .is("deleted_at", null)
        .order("submitted_at", { ascending: false })
        .limit(30),
    ]);

  const cohorts = (cohortsRes.data ?? []).map((c) => {
    const co = Array.isArray(c.courses) ? c.courses[0] : c.courses;
    return {
      id: c.id,
      name: c.name,
      course_title: co?.title ?? "Course",
    };
  });

  const sessions = (sessionsRes.data ?? []).map((s) => {
    const co = Array.isArray(s.cohorts) ? s.cohorts[0] : s.cohorts;
    return {
      id: s.id,
      title: s.title,
      starts_at: s.starts_at,
      mode: s.mode,
      cohort_name: co?.name ?? "Cohort",
    };
  });

  const seenStudents = new Map<string, string>();
  for (const row of studentsRes.data ?? []) {
    const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    if (p) {
      seenStudents.set(
        p.id,
        `${p.full_name || p.email} (${p.student_code ?? "No ID"})`
      );
    }
  }
  // If staff and no enrollments yet, also load active student profiles
  if (isStaff && seenStudents.size === 0) {
    const { data: allStudents } = await supabase
      .from("profiles")
      .select("id, full_name, email, student_code")
      .eq("role", "student")
      .eq("status", "active")
      .is("deleted_at", null);
    for (const p of allStudents ?? []) {
      seenStudents.set(
        p.id,
        `${p.full_name || p.email} (${p.student_code ?? "No ID"})`
      );
    }
  }

  const students = Array.from(seenStudents.entries()).map(([id, label]) => ({
    id,
    label,
  }));

  const submissions = (submissionsRes.data ?? []).map((sub) => {
    const p = Array.isArray(sub.profiles) ? sub.profiles[0] : sub.profiles;
    const a = Array.isArray(sub.assignments)
      ? sub.assignments[0]
      : sub.assignments;
    return {
      id: sub.id,
      student_name: p?.full_name || p?.email || "Student",
      assignment_title: a?.title ?? "Assignment",
      max_marks: Number(a?.max_marks ?? 100),
      body: sub.body,
      status: sub.status,
      marks: sub.marks !== null ? Number(sub.marks) : null,
    };
  });

  return (
    <PortalShell
      profile={profile}
      area="teacher"
      activePath="/teach"
      title="Instructor Workspace"
      subtitle="Schedule live classes, mark student attendance, publish assignments, grade submissions, and release assessment results."
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Accessible Cohorts</span>
            <Users className="h-4 w-4 text-[#0090D0]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[#0B0F14]">
            {cohorts.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Scheduled Sessions</span>
            <Calendar className="h-4 w-4 text-[#17996A]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[#0B0F14]">
            {sessions.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Submissions</span>
            <FileText className="h-4 w-4 text-[#B7791F]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[#0B0F14]">
            {submissions.length}
          </p>
        </div>
      </div>

      <TeacherWorkspace
        cohorts={cohorts}
        sessions={sessions}
        students={students}
        submissions={submissions}
      />
    </PortalShell>
  );
}
