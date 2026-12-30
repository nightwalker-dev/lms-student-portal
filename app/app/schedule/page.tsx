import {
  Calendar,
  Download,
  ExternalLink,
  FileQuestion,
  MapPin,
  Video,
} from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatKarachiDateTime } from "@/lib/utils";
import { PortalShell } from "@/components/layout/PortalShell";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";

interface UnifiedCalendarItem {
  id: string;
  source: "session" | "event";
  badge: string;
  badgeCls: string;
  title: string;
  subtitle: string | null;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  actionUrl: string | null;
  actionLabel: string;
}

const EVENT_BADGE_MAP: Record<string, { label: string; cls: string }> = {
  quiz: { label: "Quiz", cls: "bg-[#B7791F]/15 text-[#B7791F]" },
  exam: { label: "Exam", cls: "bg-[#C53030]/12 text-[#C53030]" },
  workshop: { label: "Workshop", cls: "bg-[#17996A]/12 text-[#106E4D]" },
  deadline: { label: "Deadline", cls: "bg-slate-900/10 text-[#0B0F14]" },
  holiday: { label: "Holiday", cls: "bg-slate-200 text-slate-700" },
  event: { label: "Event", cls: "bg-[#0090D0]/12 text-[#0090D0]" },
};

export default async function SchedulePage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const [{ data: sessions }, { data: events }] = await Promise.all([
    supabase
      .from("class_sessions")
      .select("id, title, starts_at, ends_at, mode, meeting_url, cohorts(name)")
      .is("deleted_at", null)
      .order("starts_at", { ascending: true })
      .limit(60),
    supabase
      .from("calendar_events")
      .select(
        "id, title, description, event_type, starts_at, ends_at, resource_url, location, courses(title), cohorts(name)"
      )
      .is("deleted_at", null)
      .order("starts_at", { ascending: true })
      .limit(60),
  ]);

  const items: UnifiedCalendarItem[] = [
    ...(sessions ?? []).map((s) => {
      const co = Array.isArray(s.cohorts) ? s.cohorts[0] : s.cohorts;
      return {
        id: `session-${s.id}`,
        source: "session" as const,
        badge: `${co?.name ?? "Cohort"} · ${s.mode.toUpperCase()}`,
        badgeCls: "bg-[#0090D0]/12 text-[#0090D0]",
        title: s.title,
        subtitle: null,
        starts_at: s.starts_at,
        ends_at: s.ends_at,
        location: s.mode === "online" ? "Online Session" : "On-Campus",
        actionUrl: s.meeting_url,
        actionLabel: "Join Session",
      };
    }),
    ...(events ?? []).map((ev) => {
      const c = Array.isArray(ev.courses) ? ev.courses[0] : ev.courses;
      const co = Array.isArray(ev.cohorts) ? ev.cohorts[0] : ev.cohorts;
      const meta = EVENT_BADGE_MAP[ev.event_type] ?? EVENT_BADGE_MAP.event!;
      const scope = [c?.title, co?.name].filter(Boolean).join(" · ");
      return {
        id: `event-${ev.id}`,
        source: "event" as const,
        badge: scope ? `${meta.label} · ${scope}` : meta.label,
        badgeCls: meta.cls,
        title: ev.title,
        subtitle: ev.description,
        starts_at: ev.starts_at,
        ends_at: ev.ends_at,
        location: ev.location,
        actionUrl: ev.resource_url,
        actionLabel:
          ev.event_type === "quiz" || ev.event_type === "exam"
            ? "Open Quiz / Resource"
            : "Open Link",
      };
    }),
  ].sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
  );

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/schedule"
      title="Schedule, Events & Quizzes"
      subtitle="Live classes, scheduled quizzes, exams, workshops, and portal events in Asia/Karachi (PKT)."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-[#0090D0]/12 px-3 py-1 font-semibold text-[#0090D0]">
            {(sessions ?? []).length} Live Sessions
          </span>
          <span className="rounded-full bg-[#B7791F]/15 px-3 py-1 font-semibold text-[#B7791F]">
            {(events ?? []).length} Events &amp; Quizzes
          </span>
        </div>

        <a
          href="/api/schedule/ics"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0090D0] shadow-xs hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export Calendar (.ics)
        </a>
      </div>

      {items.length === 0 ? (
        <EmptyStateCard
          icon={Calendar}
          badge="Asia/Karachi (PKT)"
          title="No upcoming sessions or quizzes scheduled"
          description="When administrators or instructors publish class sessions, quizzes, exams, or workshops, they appear here with join and resource links."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-[#0090D0]/30"
            >
              <div className="min-w-0 flex-1">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${item.badgeCls}`}
                >
                  {item.badge}
                </span>
                <h2 className="mt-2 text-base font-semibold text-[#0B0F14]">
                  {item.title}
                </h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>
                    {formatKarachiDateTime(item.starts_at)}
                    {item.ends_at
                      ? ` — ${formatKarachiDateTime(item.ends_at)}`
                      : ""}{" "}
                    (PKT)
                  </span>
                  {item.location && (
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <MapPin className="h-3 w-3" />
                      {item.location}
                    </span>
                  )}
                </p>
                {item.subtitle && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.subtitle}
                  </p>
                )}
              </div>

              {item.actionUrl && (
                <a
                  href={item.actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition ${
                    item.source === "session"
                      ? "bg-[#0090D0] hover:bg-[#007BB3]"
                      : "bg-[#17996A] hover:bg-[#106E4D]"
                  }`}
                >
                  {item.source === "session" ? (
                    <Video className="h-4 w-4" />
                  ) : (
                    <FileQuestion className="h-4 w-4" />
                  )}
                  <span>{item.actionLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
