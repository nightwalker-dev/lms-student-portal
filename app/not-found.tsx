import Link from "next/link";
import { Compass, ArrowLeft } from "lucide-react";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";

export default function NotFoundPage() {
  return (
    <main className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm text-center">
        <div className="flex justify-center mb-6">
          <TechTitansLogo />
        </div>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0090D0]/10 text-[#0090D0]">
          <Compass className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <h1 className="text-2xl font-semibold text-[#0B0F14]">
          Page Not Found (404)
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you requested does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#007BB3]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to Tech Titans Portal
        </Link>
      </div>
    </main>
  );
}
