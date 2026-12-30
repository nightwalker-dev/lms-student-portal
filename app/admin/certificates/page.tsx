import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import { CertificatesManager } from "@/components/admin/CertificatesManager";

export default async function AdminCertificatesPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const [studentsRes, cohortsRes, certsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, student_code")
      .eq("role", "student")
      .eq("status", "active")
      .is("deleted_at", null),
    supabase
      .from("cohorts")
      .select("id, name, courses(title)")
      .is("deleted_at", null),
    supabase
      .from("certificates")
      .select(
        "id, code, issued_at, revoked_at, profiles(full_name, email, student_code), courses(title)"
      )
      .is("deleted_at", null)
      .order("issued_at", { ascending: false }),
  ]);

  const students = (studentsRes.data ?? []).map((s) => ({
    id: s.id,
    label: `${s.full_name || s.email} (${s.student_code ?? "No ID"})`,
  }));

  const cohorts = (cohortsRes.data ?? []).map((c) => {
    const co = Array.isArray(c.courses) ? c.courses[0] : c.courses;
    return {
      id: c.id,
      label: `${c.name} — ${co?.title ?? "Course"}`,
    };
  });

  const certificates = (certsRes.data ?? []).map((cert) => {
    const p = Array.isArray(cert.profiles) ? cert.profiles[0] : cert.profiles;
    const co = Array.isArray(cert.courses) ? cert.courses[0] : cert.courses;
    return {
      id: cert.id,
      code: cert.code,
      student_name: p?.full_name || p?.email || "Student",
      student_code: p?.student_code ?? null,
      course_title: co?.title ?? "Course",
      issued_at: cert.issued_at,
      revoked_at: cert.revoked_at,
    };
  });

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin/certificates"
      title="Certificates & Verification"
      subtitle="Issue official Tech Titans completion certificates with public verification codes (/verify/[code]) and revocation controls."
    >
      <CertificatesManager
        students={students}
        cohorts={cohorts}
        certificates={certificates}
      />
    </PortalShell>
  );
}
