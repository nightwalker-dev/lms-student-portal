import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  NotificationsInbox,
  type NotificationItem,
} from "@/components/student/NotificationsInbox";

export default async function NotificationsPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, read_at, created_at")
    .eq("user_id", profile.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/notifications"
      title="Notification Center"
      subtitle="Real-time alerts for announcements, enrollments, live classes, assignments, published grades, attendance, and certificates."
    >
      <NotificationsInbox initialItems={(data ?? []) as NotificationItem[]} />
    </PortalShell>
  );
}
