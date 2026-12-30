import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  CourseMaterialManager,
  type AdminMaterialItem,
  type CourseItem,
} from "@/components/admin/CourseMaterialManager";

export default async function AdminCoursesPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const [{ data: courses }, { data: materials }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title, slug, description, duration_weeks, status, image_url")
      .is("deleted_at", null)
      .order("title", { ascending: true }),
    supabase
      .from("materials")
      .select(
        "id, title, kind, size_bytes, external_url, course_id, created_at, courses(title)"
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

  const materialItems: AdminMaterialItem[] = (materials ?? []).map((m) => {
    const c = Array.isArray(m.courses) ? m.courses[0] : m.courses;
    return {
      id: m.id,
      title: m.title,
      kind: m.kind,
      size_bytes: m.size_bytes,
      external_url: m.external_url ?? null,
      course_id: m.course_id ?? null,
      course_title: c?.title ?? "General",
      created_at: m.created_at,
    };
  });

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin/courses"
      title="Courses & Learning Materials"
      subtitle="Create, edit, and delete Tech Titans programs, pick web cover photography, and manage PDFs, PowerPoint slides, and Google Drive links."
    >
      <CourseMaterialManager
        courses={(courses ?? []) as CourseItem[]}
        initialMaterials={materialItems}
      />
    </PortalShell>
  );
}
