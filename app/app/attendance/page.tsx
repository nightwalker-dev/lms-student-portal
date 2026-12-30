import { ClipboardCheck } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatKarachiDateTime } from "@/lib/utils";
import { PortalShell } from "@/components/layout/PortalShell";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";

export default async function AttendancePage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const { data: rows } = await supabase
    .from("attendance")
    .select(
      "id, status, reason, created_at, class_sessions(title, starts_at, mode)"
    )
    .eq("student_id", profile.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const list = rows ?? [];
  const total = list.length;
  const present = list.filter((r) => r.status === "present").length;
  const late = list.filter((r) => r.status === "late").length;
  const excused = list.filter((r) => r.status === "excused").length;
  const absent = list.filter((r) => r.status === "absent").length;
  const pct = total > 0 ? Math.round(((present + late) / total) * 100) : null;

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/attendance"
      title="Attendance"
      subtitle="Track your session attendance percentage and audit-verified history. Certificate eligibility target: ≥ 75%."
    >
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs text-slate-500">Overall</p>
          <p className="mt-1 text-2xl font-semibold text-[#0090D0]">
            {pct !== null ? `${pct}%` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs text-slate-500">Present</p>
          <p className="mt-1 text-2xl font-semibold text-[#17996A]">{present}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs text-slate-500">Late</p>
          <p className="mt-1 text-2xl font-semibold text-[#B7791F]">{late}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs text-slate-500">Excused</p>
          <p className="mt-1 text-2xl font-semibold text-slate-700">{excused}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs text-slate-500">Absent</p>
          <p className="mt-1 text-2xl font-semibold text-[#C53030]">{absent}</p>
        </div>
      </div>

      {total === 0 ? (
        <EmptyStateCard
          icon={ClipboardCheck}
          badge="RLS-Protected"
          title="No attendance records yet"
          description="Attendance marked by your cohort instructor (present, late, excused, or absent) appears here with full audit transparency."
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                  <th className="px-6 py-3 font-medium">Session</th>
                  <th className="px-6 py-3 font-medium">Date (PKT)</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((r) => {
                  const s = Array.isArray(r.class_sessions)
                    ? r.class_sessions[0]
                    : r.class_sessions;
                  return (
                    <tr key={r.id}>
                      <td className="px-6 py-3.5 font-medium">
                        {s?.title ?? "Class Session"}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-500">
                        {formatKarachiDateTime(s?.starts_at ?? r.created_at)}
                      </td>
                      <td className="px-6 py-3.5 capitalize font-semibold text-xs">
                        {r.status}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-500">
                        {r.reason ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
