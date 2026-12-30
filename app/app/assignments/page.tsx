import { FileText } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import {
  AssignmentSubmissionList,
  type StudentAssignmentItem,
} from "@/components/student/AssignmentSubmissionList";

export default async function AssignmentsPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const [asgRes, subRes] = await Promise.all([
    supabase
      .from("assignments")
      .select(
        "id, title, instructions, due_at, max_marks, allow_resubmit, cohorts(name)"
      )
      .is("deleted_at", null)
      .order("due_at", { ascending: true }),
    supabase
      .from("submissions")
      .select("id, assignment_id, body, status, marks, feedback, submitted_at")
      .eq("student_id", profile.id)
      .is("deleted_at", null)
      .order("version", { ascending: false }),
  ]);

  const latestSubByAssignment = new Map<
    string,
    StudentAssignmentItem["submission"]
  >();
  for (const s of subRes.data ?? []) {
    if (!latestSubByAssignment.has(s.assignment_id)) {
      latestSubByAssignment.set(s.assignment_id, {
        id: s.id,
        body: s.body,
        status: s.status,
        marks: s.marks !== null ? Number(s.marks) : null,
        feedback: s.feedback,
        submitted_at: s.submitted_at,
      });
    }
  }

  const items: StudentAssignmentItem[] = (asgRes.data ?? []).map((a) => {
    const co = Array.isArray(a.cohorts) ? a.cohorts[0] : a.cohorts;
    return {
      id: a.id,
      title: a.title,
      instructions: a.instructions,
      due_at: a.due_at,
      max_marks: Number(a.max_marks),
      allow_resubmit: Boolean(a.allow_resubmit),
      cohort_name: co?.name ?? "Cohort",
      submission: latestSubByAssignment.get(a.id) ?? null,
    };
  });

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/assignments"
      title="Assignments"
      subtitle="View briefs, due dates in PKT, submit your work directly, and inspect instructor grades & feedback."
    >
      {items.length === 0 ? (
        <EmptyStateCard
          icon={FileText}
          title="No assignments posted yet"
          description="Assignments published for your enrolled cohorts appear here with live submission and grading."
        />
      ) : (
        <AssignmentSubmissionList assignments={items} />
      )}
    </PortalShell>
  );
}
