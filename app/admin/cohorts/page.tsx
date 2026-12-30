import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import { CohortsEnrollmentsManager } from "@/components/admin/CohortsEnrollmentsManager";

export default async function AdminCohortsPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const [coursesRes, cohortsRes, usersRes, enrollmentsRes] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title")
      .is("deleted_at", null)
      .order("title"),
    supabase
      .from("cohorts")
      .select("id, name, start_date, end_date, capacity, status, courses(title)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, full_name, email, student_code, role")
      .eq("status", "active")
      .is("deleted_at", null)
      .order("full_name"),
    supabase
      .from("enrollments")
      .select(
        "id, status, profiles(full_name, email, student_code), cohorts(name)"
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const courses = (coursesRes.data ?? []).map((c) => ({
    id: c.id,
    label: c.title,
  }));

  const cohorts = (cohortsRes.data ?? []).map((c) => {
    const course = Array.isArray(c.courses) ? c.courses[0] : c.courses;
    return {
      id: c.id,
      name: c.name,
      course_title: course?.title ?? "Course",
      start_date: c.start_date,
      end_date: c.end_date,
      capacity: c.capacity,
      status: c.status,
    };
  });

  const allUsers = usersRes.data ?? [];
  const students = allUsers
    .filter((u) => u.role === "student")
    .map((u) => ({
      id: u.id,
      label: `${u.full_name || u.email} (${u.student_code ?? "No ID"})`,
    }));

  const teachers = allUsers
    .filter((u) => ["teacher", "admin", "super_admin"].includes(u.role))
    .map((u) => ({
      id: u.id,
      label: `${u.full_name || u.email} [${u.role}]`,
    }));

  const enrollments = (enrollmentsRes.data ?? []).map((en) => {
    const p = Array.isArray(en.profiles) ? en.profiles[0] : en.profiles;
    const co = Array.isArray(en.cohorts) ? en.cohorts[0] : en.cohorts;
    return {
      id: en.id,
      student_name: p?.full_name || p?.email || "Student",
      student_code: p?.student_code ?? null,
      cohort_name: co?.name ?? "Cohort",
      status: en.status,
    };
  });

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin/cohorts"
      title="Cohorts, Enrollments & Teachers"
      subtitle="Create batches, enroll active students, and assign cohort instructors with instant bell notifications."
    >
      <CohortsEnrollmentsManager
        courses={courses}
        cohorts={cohorts}
        students={students}
        teachers={teachers}
        enrollments={enrollments}
      />
    </PortalShell>
  );
}
