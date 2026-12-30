import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import {
  AdminUsersManager,
  type AdminUserRow,
} from "@/components/admin/AdminUsersManager";

export default async function AdminUsersPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const { data: users } = await supabase
    .from("profiles")
    .select(
      "id, student_code, full_name, email, phone, city, role, status, created_at, deleted_at"
    )
    .order("created_at", { ascending: false });

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin/users"
      title="Users & Super Admin Access"
      subtitle="Add new students, teachers, or admins, assign roles, approve pending accounts, and soft-delete or restore users with full audit logging."
    >
      <AdminUsersManager
        currentUserId={profile.id}
        currentUserRole={profile.role}
        initialUsers={(users ?? []) as AdminUserRow[]}
      />
    </PortalShell>
  );
}
