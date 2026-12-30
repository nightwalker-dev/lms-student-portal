import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  type AppRole,
  type UserProfile,
  homePathForRole,
} from "@/lib/rbac/roles";

export async function getAuthenticatedProfile(): Promise<UserProfile | null> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, student_code, full_name, email, phone, city, bio, avatar_path, role, status, onboarding_completed, theme_preference, created_at"
    )
    .eq("id", user.id)
    .is("deleted_at", null)
    .single();

  if (profileError || !profile) return null;
  return profile as UserProfile;
}

export async function requireActiveProfile(
  allowedRoles?: AppRole[]
): Promise<UserProfile> {
  const profile = await getAuthenticatedProfile();

  if (!profile) {
    redirect("/");
  }

  if (profile.status === "pending") {
    redirect("/pending");
  }

  if (profile.status !== "active") {
    redirect("/403");
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    redirect("/403");
  }

  return profile;
}

export function resolvePostAuthDestination(profile: UserProfile | null): string {
  if (!profile) return "/";
  if (profile.status === "pending") return "/pending";
  if (profile.status !== "active") return "/403";
  if (!profile.onboarding_completed && profile.role === "student") {
    return "/app/onboarding";
  }
  return homePathForRole(profile.role);
}
