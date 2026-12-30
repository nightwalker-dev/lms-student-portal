"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Loader2,
  MapPin,
  Trash2,
} from "lucide-react";

export interface CalendarEventRow {
  id: string;
  title: string;
  description: string | null;
  event_type: "event" | "quiz" | "exam" | "workshop" | "deadline" | "holiday";
  starts_at: string;
  ends_at: string | null;
  course_title: string | null;
  cohort_name: string | null;
  resource_url: string | null;
  location: string | null;
}

interface AdminCalendarManagerProps {
  initialEvents: CalendarEventRow[];
  courses: Array<{ id: string; title: string }>;
  cohorts: Array<{ id: string; name: string }>;
}

const EVENT_TYPE_BADGES: Record<
  CalendarEventRow["event_type"],
  { label: string; cls: string }
> = {
  event: { label: "Event", cls: "bg-[#0090D0]/12 text-[#0090D0]" },
  quiz: { label: "Quiz", cls: "bg-[#B7791F]/15 text-[#B7791F]" },
  exam: { label: "Exam", cls: "bg-[#C53030]/12 text-[#C53030]" },
  workshop: { label: "Workshop", cls: "bg-[#17996A]/12 text-[#106E4D]" },
  deadline: { label: "Deadline", cls: "bg-slate-900/10 text-[#0B0F14]" },
  holiday: { label: "Holiday", cls: "bg-slate-200 text-slate-700" },
};

export function AdminCalendarManager({
  initialEvents,
  courses,
  cohorts,
}: AdminCalendarManagerProps) {
  const router = useRouter();
  const [events, setEvents] = useState<CalendarEventRow[]>(initialEvents);
  const [title, setTitle] = useState("");
  const [eventType, setEventType] =
    useState<CalendarEventRow["event_type"]>("quiz");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [courseId, setCourseId] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [location, setLocation] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !startsAt) return;
    setFeedback(null);
    setSaving(true);
    try {
      const startIso = new Date(startsAt).toISOString();
      const endIso = endsAt ? new Date(endsAt).toISOString() : null;
      const res = await fetch("/api/admin/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          event_type: eventType,
          starts_at: startIso,
          ends_at: endIso,
          course_id: courseId || null,
          cohort_id: cohortId || null,
          resource_url: resourceUrl.trim() || null,
          location: location.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        event?: {
          id: string;
          title: string;
          description: string | null;
          event_type: CalendarEventRow["event_type"];
          starts_at: string;
          ends_at: string | null;
          resource_url: string | null;
          location: string | null;
        };
        error?: { message?: string };
      };
      if (!res.ok || !json.event) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not publish calendar item.",
        });
      } else {
        const cTitle = courses.find((c) => c.id === courseId)?.title ?? null;
        const coName = cohorts.find((c) => c.id === cohortId)?.name ?? null;
        setEvents((prev) => [
          ...prev,
          {
            ...json.event!,
            course_title: cTitle,
            cohort_name: coName,
          },
        ]);
        setTitle("");
        setDescription("");
        setStartsAt("");
        setEndsAt("");
        setLocation("");
        setResourceUrl("");
        setFeedback({
          type: "ok",
          text: `Published "${json.event.title}" to the student & portal calendar.`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error publishing event." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: "Could not remove calendar item." });
      } else {
        setEvents((prev) => prev.filter((ev) => ev.id !== id));
        setFeedback({ type: "ok", text: "Calendar item archived." });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error removing event." });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={
            feedback.type === "ok"
              ? "flex items-center gap-2 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]"
              : "flex items-center gap-2 rounded-2xl border border-[#C53030]/25 bg-[#C53030]/8 px-4 py-3 text-sm text-[#C53030]"
          }
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Create Event / Quiz / Exam Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <CalendarPlus className="h-5 w-5 text-[#0090D0]" strokeWidth={1.75} />
          <h2 className="text-base font-semibold text-[#0B0F14]">
            Add Calendar Event, Quiz, Exam, or Workshop
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cybersecurity Module 2 Quiz or Live AI Workshop"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Category
            </label>
            <select
              value={eventType}
              onChange={(e) =>
                setEventType(e.target.value as CalendarEventRow["event_type"])
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
            >
              <option value="quiz">Quiz</option>
              <option value="exam">Exam / Assessment</option>
              <option value="event">Portal Event</option>
              <option value="workshop">Workshop / Guest Session</option>
              <option value="deadline">Assignment Deadline</option>
              <option value="holiday">Holiday / Break</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Start Date &amp; Time
            </label>
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              End Date &amp; Time (optional)
            </label>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Location / Mode (optional)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Online (Zoom) or Lahore Campus Lab 2"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Course (optional)
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Target Cohort (blank = All Students)
            </label>
            <select
              value={cohortId}
              onChange={(e) => setCohortId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
            >
              <option value="">All Portal Students</option>
              {cohorts.map((co) => (
                <option key={co.id} value={co.id}>
                  {co.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Quiz / Google Drive / PDF Link (https://)
            </label>
            <input
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="https://drive.google.com/... or Google Form quiz link"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Instructions / Notes (optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Topics covered, quiz rules, or preparation materials..."
            className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CalendarPlus className="h-4 w-4" />
          )}
          <span>Publish to Calendar</span>
        </button>
      </form>

      {/* Scheduled Events & Quizzes List */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#17996A]" />
            <h2 className="text-base font-semibold text-[#0B0F14]">
              Scheduled Events &amp; Quizzes ({events.length})
            </h2>
          </div>
        </div>

        {events.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-[#F7F7F7] px-4 py-8 text-center text-xs text-slate-500">
            No events or quizzes scheduled yet. Use the form above to publish
            your first quiz, exam, workshop, or portal event.
          </p>
        ) : (
          <div className="space-y-3">
            {events.map((ev) => {
              const badge = EVENT_TYPE_BADGES[ev.event_type];
              return (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-[#FAFAFA] p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {ev.course_title && (
                        <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                          {ev.course_title}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">
                        {ev.cohort_name ?? "All Students"}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#0B0F14]">
                      {ev.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {new Date(ev.starts_at).toLocaleString("en-PK", {
                        timeZone: "Asia/Karachi",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      PKT
                      {ev.location ? ` · ${ev.location}` : ""}
                    </p>
                    {ev.description && (
                      <p className="mt-1 text-xs text-slate-600">
                        {ev.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {ev.resource_url && (
                      <a
                        href={ev.resource_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#0090D0]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#0090D0] hover:bg-[#0090D0]/5"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Resource
                      </a>
                    )}
                    {ev.location && (
                      <span className="hidden items-center gap-1 text-[11px] text-slate-400">
                        <MapPin className="h-3 w-3" />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(ev.id)}
                      disabled={deletingId === ev.id}
                      aria-label={`Remove ${ev.title}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#C53030]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#C53030] hover:bg-[#C53030]/5 disabled:opacity-50 cursor-pointer"
                    >
                      {deletingId === ev.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
