import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  AdminCalendarManager,
  type CalendarEventRow,
} from "@/components/admin/AdminCalendarManager";

export default async function AdminCalendarPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const [{ data: events }, { data: courses }, { data: cohorts }] =
    await Promise.all([
      supabase
        .from("calendar_events")
        .select(
          "id, title, description, event_type, starts_at, ends_at, resource_url, location, courses(title), cohorts(name)"
        )
        .is("deleted_at", null)
        .order("starts_at", { ascending: true })
        .limit(100),
      supabase
        .from("courses")
        .select("id, title")
        .is("deleted_at", null)
        .order("title", { ascending: true }),
      supabase
        .from("cohorts")
        .select("id, name")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
    ]);

  const rows: CalendarEventRow[] = (events ?? []).map((ev) => {
    const c = Array.isArray(ev.courses) ? ev.courses[0] : ev.courses;
    const co = Array.isArray(ev.cohorts) ? ev.cohorts[0] : ev.cohorts;
    return {
      id: ev.id,
      title: ev.title,
      description: ev.description,
      event_type: ev.event_type as CalendarEventRow["event_type"],
      starts_at: ev.starts_at,
      ends_at: ev.ends_at,
      course_title: c?.title ?? null,
      cohort_name: co?.name ?? null,
      resource_url: ev.resource_url,
      location: ev.location,
    };
  });

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin/calendar"
      title="Calendar, Events & Quizzes"
      subtitle="Schedule quizzes, exams, workshops, deadlines, and portal events with optional Google Drive or quiz links."
    >
      <AdminCalendarManager
        initialEvents={rows}
        courses={courses ?? []}
        cohorts={cohorts ?? []}
      />
    </PortalShell>
  );
}
