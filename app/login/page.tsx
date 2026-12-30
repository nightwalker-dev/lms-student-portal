import { LoginExperience } from "@/components/auth/LoginExperience";

/**
 * Direct /login route that always displays the Tech Titans login experience
 * (useful for switching accounts or viewing the login screen anytime).
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  return <LoginExperience initialError={params.error} nextPath={params.next} />;
}
