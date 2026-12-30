import Link from "next/link";
import { Clock, ArrowRight } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { PortalShell } from "@/components/layout/PortalShell";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import {
  AdminUsersManager,
  type AdminUserRow,
} from "@/components/admin/AdminUsersManager";

export default async function AdminApprovalsPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const { data: pendingUsers } = await supabase
    .from("profiles")
    .select(
      "id, student_code, full_name, email, phone, city, role, status, created_at, deleted_at"
    )
    .eq("status", "pending")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin/approvals"
      title="Pending Approvals"
      subtitle="Approve new sign-ups to issue their permanent Student ID (TTP-YY-NNNN), or suspend unauthorized requests."
    >
      {(pendingUsers ?? []).length === 0 ? (
        <div className="space-y-4">
          <EmptyStateCard
            icon={Clock}
            title="No pending approvals"
            description="Uninvited users who sign in with Google or Email will appear here for one-click approval."
          />
          <div className="text-center">
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0090D0] hover:underline"
            >
              <span>Manage all users &amp; add new accounts</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <AdminUsersManager
          currentUserId={profile.id}
          currentUserRole={profile.role}
          initialUsers={(pendingUsers ?? []) as AdminUserRow[]}
        />
      )}
    </PortalShell>
  );
}
