import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import { ProfileAccountEditor } from "@/components/student/ProfileAccountEditor";

export default async function StudentProfilePage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/profile"
      title="Account & Profile Center"
      subtitle="Update your Tech Titans Pakistan personal details, inspect your permanent ID, and manage your password."
    >
      <ProfileAccountEditor profile={profile} />
    </PortalShell>
  );
}
