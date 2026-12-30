import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatKarachiDateTime } from "@/lib/utils";
import { PortalShell } from "@/components/layout/PortalShell";

const ACTIVE_SECURITY_LAYERS = [
  {
    title: "PostgreSQL RLS & Role Guard",
    detail: "Every domain table enforces RLS + immutable TTP-YY-NNNN trigger",
  },
  {
    title: "Cloudflare Turnstile Gate",
    detail: "Server-verified bot protection across login, signup & OAuth",
  },
  {
    title: "Tiered Edge Rate Shield",
    detail: "14/min auth · 25/min AI & cert verify · 90/min API bounded map",
  },
  {
    title: "Fetch-Metadata CSRF Guard",
    detail: "Sec-Fetch-Site + strict Origin/Referer validation on mutations",
  },
  {
    title: "Binary Magic-Byte Scanner",
    detail: "File header byte verification + private signed storage URLs",
  },
  {
    title: "Salted SHA-256 Audit Trail",
    detail: "Append-only audit_events with privacy-hashed IP & User-Agent",
  },
];

export default async function AdminDashboardPage() {
  const profile = await requireActiveProfile(["admin", "super_admin"]);
  const supabase = await createServerSupabase();

  const [studentsRes, pendingRes, coursesRes, cohortsRes, auditRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "student")
        .eq("status", "active")
        .is("deleted_at", null),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
        .is("deleted_at", null),
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null),
      supabase
        .from("cohorts")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null),
      supabase
        .from("audit_events")
        .select("id, action, entity, created_at")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

  const metrics = [
    {
      label: "Active Students",
      value: studentsRes.count ?? 0,
      href: "/admin/users",
      icon: Users,
      accent: "text-[#0090D0]",
    },
    {
      label: "Pending Approvals",
      value: pendingRes.count ?? 0,
      href: "/admin/approvals",
      icon: Clock,
      accent: "text-[#B7791F]",
    },
    {
      label: "Official Courses",
      value: coursesRes.count ?? 0,
      href: "/admin/courses",
      icon: BookOpen,
      accent: "text-[#17996A]",
    },
    {
      label: "Active Cohorts",
      value: cohortsRes.count ?? 0,
      href: "/admin/cohorts",
      icon: ShieldCheck,
      accent: "text-[#0090D0]",
    },
  ];

  return (
    <PortalShell
      profile={profile}
      area="admin"
      activePath="/admin"
      title="Admin Command Center"
      subtitle="Full oversight of Tech Titans Pakistan students, teachers, cohorts, approvals, cybersecurity shield, and audit logs."
    >
      {/* 3D Innovation Campus Architectural Hero */}
      <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-[#070E18] text-white shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                <Lock className="h-3 w-3" />
                Enterprise Cybersecurity Shield · Active
              </span>
              <h2 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
                Tech Titans Pakistan Operations &amp; Governance
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                Manage student approvals, permanent TTP-YY-NNNN IDs, course
                cover photography, private Google Drive &amp; PDF resources, PKT
                calendar exams, and verified certificates from one unified
                command deck.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/admin/approvals"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0090D0] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#007BB3]"
              >
                Review Approvals ({pendingRes.count ?? 0})
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/admin/courses"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                Course &amp; Image Builder
              </Link>
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                Users &amp; Roles
              </Link>
            </div>
          </div>

          <div className="relative min-h-[210px] lg:col-span-5">
            <Image
              src="/campus/innovation-campus-3d.jpg"
              alt="Tech Titans Innovation Campus 3D Architectural Render"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
              priority
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#070E18] via-[#070E18]/30 to-transparent"
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.label}
              href={m.href}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#0090D0]/40"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">{m.label}</span>
                <Icon className={`h-4 w-4 ${m.accent}`} strokeWidth={1.75} />
              </div>
              <p className="mt-3 text-3xl font-semibold text-[#0B0F14]">
                {m.value}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Live Cybersecurity Posture Matrix */}
      <section className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0B0F14]">
              Defense-in-Depth Cybersecurity Shield Status
            </h2>
            <p className="text-xs text-slate-500">
              Multi-layer database, edge, origin, and binary upload protections
              running alongside Cloudflare Turnstile.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#17996A]/12 px-3 py-1 text-xs font-semibold text-[#106E4D]">
            <CheckCircle2 className="h-3.5 w-3.5" />6 / 6 Shields Enforced
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACTIVE_SECURITY_LAYERS.map((layer) => (
            <div
              key={layer.title}
              className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-3.5"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#17996A]" />
              <div>
                <p className="text-xs font-semibold text-[#0B0F14]">
                  {layer.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {layer.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-[#0B0F14]">
          Recent Audit Events (Append-Only)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Every sensitive action across roles, enrollments, attendance, grades,
          materials, and certificates is recorded immutably.
        </p>

        {(auditRes.data ?? []).length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-[#F7F7F7] p-6 text-sm text-slate-600">
            No audit events recorded yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 pr-4 font-medium">Entity</th>
                  <th className="py-2.5 font-medium">Timestamp (PKT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(auditRes.data ?? []).map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0090D0]">
                      {ev.action}
                    </td>
                    <td className="py-3 pr-4 text-slate-700">{ev.entity}</td>
                    <td className="py-3 text-xs text-slate-500">
                      {formatKarachiDateTime(ev.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PortalShell>
  );
}
