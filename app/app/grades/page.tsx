import { GraduationCap } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatKarachiDate } from "@/lib/utils";
import { PortalShell } from "@/components/layout/PortalShell";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";

export default async function GradesPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const [gradesRes, subsRes] = await Promise.all([
    supabase
      .from("grades")
      .select(
        "id, marks, published_at, assessments(title, type, max_marks, weight, published)"
      )
      .eq("student_id", profile.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("submissions")
      .select("id, marks, graded_at, feedback, assignments(title, max_marks)")
      .eq("student_id", profile.id)
      .eq("status", "graded")
      .is("deleted_at", null)
      .order("graded_at", { ascending: false }),
  ]);

  const rows: Array<{
    id: string;
    title: string;
    category: string;
    marks: number;
    maxMarks: number;
    date: string | null;
    note: string;
  }> = [];

  for (const g of gradesRes.data ?? []) {
    const a = Array.isArray(g.assessments) ? g.assessments[0] : g.assessments;
    if (!a || !a.published) continue;
    rows.push({
      id: g.id,
      title: a.title,
      category: a.type.toUpperCase(),
      marks: Number(g.marks),
      maxMarks: Number(a.max_marks),
      date: g.published_at,
      note: `Weight ${a.weight}%`,
    });
  }

  for (const s of subsRes.data ?? []) {
    const a = Array.isArray(s.assignments) ? s.assignments[0] : s.assignments;
    if (!a || s.marks === null) continue;
    rows.push({
      id: s.id,
      title: a.title,
      category: "ASSIGNMENT",
      marks: Number(s.marks),
      maxMarks: Number(a.max_marks),
      date: s.graded_at,
      note: s.feedback || "Graded",
    });
  }

  const totalEarned = rows.reduce((sum, r) => sum + r.marks, 0);
  const totalMax = rows.reduce((sum, r) => sum + r.maxMarks, 0);
  const overallPct =
    totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : null;

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/grades"
      title="Grades & Assessments"
      subtitle="Published results for quizzes, tests, projects, final examinations, and graded assignments."
    >
      {rows.length === 0 ? (
        <EmptyStateCard
          icon={GraduationCap}
          badge="Published Only"
          title="No published grades yet"
          description="Draft marks remain hidden until your instructor officially publishes results. Published grades appear here automatically."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <p className="text-xs text-slate-500">Overall Average</p>
              <p className="mt-1 text-3xl font-semibold text-[#0090D0]">
                {overallPct !== null ? `${overallPct}%` : "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <p className="text-xs text-slate-500">Total Points</p>
              <p className="mt-1 text-3xl font-semibold text-[#17996A]">
                {totalEarned} / {totalMax}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <p className="text-xs text-slate-500">Graded Items</p>
              <p className="mt-1 text-3xl font-semibold text-[#0B0F14]">
                {rows.length}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                    <th className="px-6 py-3 font-medium">Assessment</th>
                    <th className="px-6 py-3 font-medium">Category</th>
                    <th className="px-6 py-3 font-medium">Score</th>
                    <th className="px-6 py-3 font-medium">Published</th>
                    <th className="px-6 py-3 font-medium">Feedback / Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-6 py-3.5 font-semibold">{r.title}</td>
                      <td className="px-6 py-3.5">
                        <span className="rounded-full bg-[#0090D0]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0090D0]">
                          {r.category}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-mono font-semibold text-[#106E4D]">
                        {r.marks} / {r.maxMarks}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-500">
                        {formatKarachiDate(r.date)}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {r.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
