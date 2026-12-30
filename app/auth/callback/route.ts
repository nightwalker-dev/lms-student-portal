import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/utils";
import { homePathForRole, type AppRole } from "@/lib/rbac/roles";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");
  const trustedOrigin = process.env.APP_ORIGIN || origin;

  if (!code) {
    return NextResponse.redirect(
      new URL("/?error=missing_oauth_code", trustedOrigin)
    );
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL("/?error=oauth_exchange_failed", trustedOrigin)
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/?error=no_session", trustedOrigin));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status, onboarding_completed")
    .eq("id", user.id)
    .is("deleted_at", null)
    .single();

  if (!profile || profile.status === "pending") {
    return NextResponse.redirect(new URL("/pending", trustedOrigin));
  }

  if (profile.status !== "active") {
    return NextResponse.redirect(new URL("/403", trustedOrigin));
  }

  if (!profile.onboarding_completed && profile.role === "student") {
    return NextResponse.redirect(new URL("/app/onboarding", trustedOrigin));
  }

  const safeNext = nextParam
    ? sanitizeNextPath(nextParam)
    : homePathForRole(profile.role as AppRole);

  return NextResponse.redirect(new URL(safeNext, trustedOrigin));
}
