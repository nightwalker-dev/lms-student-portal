import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  CompleteSettingsCenter,
  type UserPreferences,
} from "@/components/settings/CompleteSettingsCenter";

export default async function SettingsPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const [prefRow, notifRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("preferences")
      .eq("id", profile.id)
      .single(),
    supabase
      .from("notification_prefs")
      .select("type, in_app, email")
      .eq("user_id", profile.id)
      .is("deleted_at", null),
  ]);

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/settings"
      title="Settings Center"
      subtitle="Complete personalization, appearance modes, security, privacy, notifications, portal guide, and admin backup."
    >
      <CompleteSettingsCenter
        profile={profile}
        initialPreferences={
          (prefRow.data?.preferences as Partial<UserPreferences> | null) ?? null
        }
        initialNotificationPrefs={notifRes.data ?? []}
      />
    </PortalShell>
  );
}
