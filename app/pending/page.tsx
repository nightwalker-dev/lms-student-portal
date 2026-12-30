import { Clock, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { getAuthenticatedProfile } from "@/lib/auth/session";
import { homePathForRole } from "@/lib/rbac/roles";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";
import { SignOutButton } from "@/components/shared/SignOutButton";

export default async function PendingApprovalPage() {
  const profile = await getAuthenticatedProfile();

  if (!profile) {
    redirect("/");
  }

  if (profile.status === "active") {
    redirect(homePathForRole(profile.role));
  }

  return (
    <main className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <TechTitansLogo showTagline className="mb-8" />

        <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0090D0]/10 text-[#0090D0]">
          <Clock className="h-6 w-6" strokeWidth={1.75} />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-[#0B0F14]">
          Account Pending Approval
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Your Google account (<span className="font-mono text-slate-900">{profile.email}</span>)
          is signed in, but has not been matched to an active Tech Titans Pakistan
          invitation yet. Once an administrator approves your enrollment, your
          permanent Student ID will be issued automatically.
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#17996A]/20 bg-[#17996A]/5 p-4 text-xs text-slate-700">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#17996A]"
            strokeWidth={1.75}
          />
          <span>
            For student privacy and security, no portal records, cohorts, or
            materials are accessible until your enrollment is verified by Tech
            Titans staff.
          </span>
        </div>

        <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-100 pt-6">
          <span className="text-xs text-slate-500">
            Need help? Contact Tech Titans admissions.
          </span>
          <SignOutButton label="Sign out" />
        </div>
      </div>
    </main>
  );
}
