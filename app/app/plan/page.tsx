import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  LearningPlanBoard,
  type RawStudentTask,
} from "@/components/student/LearningPlanBoard";

export default async function StudentLearningPlanPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const [{ data: tasks }, { data: courses }] = await Promise.all([
    supabase
      .from("student_tasks")
      .select("id, title, tag, priority, status, due_at")
      .eq("user_id", profile.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("courses")
      .select("title")
      .is("deleted_at", null)
      .order("title", { ascending: true }),
  ]);

  const studentTasks: RawStudentTask[] = (tasks ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    tag: t.tag,
    priority: t.priority as RawStudentTask["priority"],
    status: t.status as RawStudentTask["status"],
    due_at: t.due_at,
  }));

  const courseOptions = (courses ?? []).map((c) => c.title);

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/plan"
      title="Learning Plan"
      subtitle="Organize your Tech Titans coursework into expandable milestones with live progress tracking."
    >
      <LearningPlanBoard
        initialStudentTasks={studentTasks}
        courseOptions={courseOptions}
      />
    </PortalShell>
  );
}
