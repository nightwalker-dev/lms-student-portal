import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Privileged service-role client.
 * NEVER import in client components or use for user-scoped reads.
 * Only for audited admin operations (invitations, approvals, role changes, certificate issuance).
 */
export function createAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not configured. See TODO_OWNER.md."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
