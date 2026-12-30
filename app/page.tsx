import { redirect } from "next/navigation";
import {
  getAuthenticatedProfile,
  resolvePostAuthDestination,
} from "@/lib/auth/session";
import { LoginExperience } from "@/components/auth/LoginExperience";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const profile = await getAuthenticatedProfile();

  if (profile) {
    redirect(resolvePostAuthDestination(profile));
  }

  const params = await searchParams;
  return <LoginExperience initialError={params.error} nextPath={params.next} />;
}
