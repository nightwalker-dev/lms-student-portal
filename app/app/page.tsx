import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  UnifiedStudentDashboard,
  type DashboardAnnouncementItem,
  type DashboardCourseItem,
  type DashboardEnrollmentItem,
  type DashboardSessionItem,
  type DashboardTaskItem,
} from "@/components/student/UnifiedStudentDashboard";

export default async function StudentDashboardPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);

  if (profile.role === "student" && !profile.onboarding_completed) {
    redirect("/app/onboarding");
  }

  const supabase = await createServerSupabase();

  const [
    coursesRes,
    enrollmentsRes,
    sessionsRes,
    calendarEventsRes,
    attendanceRes,
    assignmentsRes,
    submissionsRes,
    personalTasksRes,
    announcementsRes,
    certificatesRes,
  ] = await Promise.all([
    supabase
      .from("courses")
      .select(
        "id, title, slug, description, duration_weeks, status, image_url"
      )
      .is("deleted_at", null)
      .order("title", { ascending: true }),
    supabase
      .from("enrollments")
      .select(
        "id, status, start_date, end_date, cohorts(name, course_id, courses(title))"
      )
      .eq("student_id", profile.id)
      .is("deleted_at", null),
    supabase
      .from("class_sessions")
      .select("id, title, starts_at, ends_at, mode, meeting_url")
      .is("deleted_at", null)
      .order("starts_at", { ascending: true })
      .limit(20),
    supabase
      .from("calendar_events")
      .select("id, title, starts_at, ends_at, event_type, resource_url")
      .is("deleted_at", null)
      .order("starts_at", { ascending: true })
      .limit(20),
    supabase
      .from("attendance")
      .select("status")
      .eq("student_id", profile.id)
      .is("deleted_at", null),
    supabase
      .from("assignments")
      .select("id, title, due_at")
      .is("deleted_at", null)
      .order("due_at", { ascending: true }),
    supabase
      .from("submissions")
      .select("assignment_id, status")
      .eq("student_id", profile.id)
      .is("deleted_at", null),
    supabase
      .from("student_tasks")
      .select("id, title, tag, priority, status, due_at")
      .eq("user_id", profile.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("announcements")
      .select("id, title, body, pinned, publish_at")
      .is("deleted_at", null)
      .order("pinned", { ascending: false })
      .order("publish_at", { ascending: false })
      .limit(6),
    supabase
      .from("certificates")
      .select("id", { count: "exact", head: true })
      .eq("student_id", profile.id)
      .is("deleted_at", null),
  ]);

  const attendanceRows = attendanceRes.data ?? [];
  const totalAttendance = attendanceRows.length;
  const presentOrLate = attendanceRows.filter(
    (r) => r.status === "present" || r.status === "late"
  ).length;

  const enrollments: DashboardEnrollmentItem[] = (
    enrollmentsRes.data ?? []
  ).map((row) => {
    const cohort = Array.isArray(row.cohorts) ? row.cohorts[0] : row.cohorts;
    const course = cohort
      ? Array.isArray(cohort.courses)
        ? cohort.courses[0]
        : cohort.courses
      : null;
    return {
      id: row.id as string,
      status: row.status as string,
      start_date: (row.start_date as string) ?? null,
      end_date: (row.end_date as string) ?? null,
      cohort_name: cohort?.name ?? "Assigned Cohort",
      course_title: course?.title ?? "Tech Titans Course",
    };
  });

  const submissionMap = new Map(
    (submissionsRes.data ?? []).map((s) => [s.assignment_id, s.status])
  );

  const assignmentTasks: DashboardTaskItem[] = (assignmentsRes.data ?? []).map(
    (a) => {
      const subStatus = submissionMap.get(a.id);
      const status =
        subStatus === "graded"
          ? "done"
          : subStatus === "submitted" || subStatus === "late"
            ? "review"
            : "todo";
      return {
        id: a.id,
        title: a.title,
        tag: "Assignment",
        pri: "high",
        status,
        dueIso: a.due_at,
        persistedPersonal: false,
      };
    }
  );

  const personalTasks: DashboardTaskItem[] = (
    personalTasksRes.data ?? []
  ).map((pt) => ({
    id: pt.id,
    title: pt.title,
    tag: pt.tag,
    pri: (pt.priority as "low" | "med" | "high") ?? "med",
    status: (pt.status as "todo" | "progress" | "review" | "done") ?? "todo",
    dueIso: pt.due_at,
    persistedPersonal: true,
  }));

  const combinedSessions: DashboardSessionItem[] = [
    ...((sessionsRes.data ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      starts_at: s.starts_at,
      ends_at: s.ends_at,
      mode: s.mode,
      meeting_url: s.meeting_url,
      kind: s.mode,
    })) as DashboardSessionItem[]),
    ...((calendarEventsRes.data ?? []).map((ev) => ({
      id: ev.id,
      title: ev.title,
      starts_at: ev.starts_at,
      ends_at: ev.ends_at,
      mode: ev.event_type,
      meeting_url: ev.resource_url,
      kind: ev.event_type,
    })) as DashboardSessionItem[]),
  ].sort(
    (a, b) =>
      new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
  );

  const firstName =
    (profile.full_name || profile.email).split(" ")[0] || "Learner";

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app"
      title={`Welcome back, ${firstName}`}
      subtitle="Unified Tech Titans learning hub — courses, milestones, PKT schedule, attendance, polls, and verified credentials."
    >
      <UnifiedStudentDashboard
        profile={profile}
        courses={(coursesRes.data ?? []) as DashboardCourseItem[]}
        enrollments={enrollments}
        sessions={combinedSessions}
        initialTasks={[...personalTasks, ...assignmentTasks]}
        announcements={
          (announcementsRes.data ?? []) as DashboardAnnouncementItem[]
        }
        attendance={{
          total: totalAttendance,
          presentOrLate,
          percentage:
            totalAttendance > 0
              ? Math.round((presentOrLate / totalAttendance) * 100)
              : null,
        }}
        certificatesCount={certificatesRes.count ?? 0}
      />
    </PortalShell>
  );
}
