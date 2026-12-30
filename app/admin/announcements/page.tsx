import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import { AnnouncementsManager } from "@/components/admin/AnnouncementsManager";

export default async function AdminAnnouncementsPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const { data } = await supabase
    .from("announcements")
    .select("id, title, body, pinned, publish_at")
    .is("deleted_at", null)
    .order("pinned", { ascending: false })
    .order("publish_at", { ascending: false })
    .limit(30);

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin/announcements"
      title="Announcements & Broadcasts"
      subtitle="Publish announcements that appear on every dashboard and ring every user's Notification Bell."
    >
      <AnnouncementsManager initialItems={data ?? []} />
    </PortalShell>
  );
}
