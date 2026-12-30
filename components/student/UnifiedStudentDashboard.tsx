"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  FolderOpen,
  Layers,
  ListChecks,
  Megaphone,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Video,
  Waves,
  X,
} from "lucide-react";
import type { UserProfile } from "@/lib/rbac/roles";
import { getCourseMedia } from "@/lib/course-media";
import {
  readCachedPreferences,
  type PortalPreferences,
} from "@/lib/preferences";
import { SolarSystemOrbit } from "@/components/ui/solar-system-orbit";
import { UiverseButton } from "@/components/ui/uiverse-button";
import { UiverseCheckbox } from "@/components/ui/uiverse-checkbox";
import { UiverseInput } from "@/components/ui/uiverse-input";
import { UiverseWeatherCard } from "@/components/ui/uiverse-weather-card";
import { ScrollExpandMedia } from "@/components/ui/scroll-expansion-hero";
import { WaterRippleImage } from "@/components/ui/water-ripple-image";

export interface DashboardCourseItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration_weeks: number | null;
  status: string;
  image_url?: string | null;
}

export interface DashboardEnrollmentItem {
  id: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  cohort_name: string;
  course_title: string;
}

export interface DashboardSessionItem {
  id: string;
  title: string;
  starts_at: string;
  ends_at?: string | null;
  mode: string;
  meeting_url: string | null;
  kind?: string;
}

export interface DashboardTaskItem {
  id: string;
  title: string;
  tag: string;
  pri: "low" | "med" | "high";
  status: "todo" | "progress" | "review" | "done";
  dueIso: string | null;
  persistedPersonal: boolean;
}

export interface DashboardAnnouncementItem {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  publish_at: string;
}

export interface UnifiedStudentDashboardProps {
  profile: UserProfile;
  courses: DashboardCourseItem[];
  enrollments: DashboardEnrollmentItem[];
  sessions: DashboardSessionItem[];
  initialTasks: DashboardTaskItem[];
  announcements: DashboardAnnouncementItem[];
  attendance: {
    total: number;
    presentOrLate: number;
    percentage: number | null;
  };
  certificatesCount: number;
}

function formatPktDate(iso: string | null): string {
  if (!iso) return "Flexible";
  try {
    return new Intl.DateTimeFormat("en-PK", {
      timeZone: "Asia/Karachi",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function formatStopwatch(totalSec: number): string {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

export function UnifiedStudentDashboard({
  profile,
  courses,
  enrollments,
  sessions,
  initialTasks,
  announcements,
  attendance,
  certificatesCount,
}: UnifiedStudentDashboardProps) {
  const [prefs, setPrefs] = useState<PortalPreferences>(() =>
    readCachedPreferences()
  );
  const [tasks, setTasks] = useState<DashboardTaskItem[]>(initialTasks);
  const [taskFilter, setTaskFilter] = useState<
    "all" | "open" | "done" | "assignments"
  >("all");
  const [newTitle, setNewTitle] = useState("");
  const [newTag, setNewTag] = useState("Cybersecurity");
  const [newPri, setNewPri] = useState<"low" | "med" | "high">("med");
  const [savingTask, setSavingTask] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  // Inline task editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPri, setEditPri] = useState<"low" | "med" | "high">("med");

  // Focus timer state (persisted locally for current study sprint)
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(0);

  // Interactive Campus Showcase mode ("closed" | "campus3d" | "expand" | "ripple")
  const [showcaseMode, setShowcaseMode] = useState<
    "closed" | "campus3d" | "expand" | "ripple"
  >("campus3d");

  useEffect(() => {
    setPrefs(readCachedPreferences());
    const onPref = (e: Event) => {
      const ce = e as CustomEvent<PortalPreferences>;
      if (ce.detail) setPrefs(ce.detail);
    };
    window.addEventListener("ttsp:preferences", onPref);
    return () => window.removeEventListener("ttsp:preferences", onPref);
  }, []);

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  const openTasksCount = useMemo(
    () => tasks.filter((t) => t.status !== "done").length,
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskFilter === "open") return t.status !== "done";
      if (taskFilter === "done") return t.status === "done";
      if (taskFilter === "assignments") return !t.persistedPersonal;
      return true;
    });
  }, [tasks, taskFilter]);

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean || savingTask) return;
    setSavingTask(true);
    setTaskError(null);
    try {
      const res = await fetch("/api/student/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: clean,
          tag: newTag.trim() || "General Study",
          priority: newPri,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setTaskError(json?.error?.message ?? "Could not create task");
      } else if (json.task) {
        setTasks((prev) => [
          {
            id: json.task.id,
            title: json.task.title,
            tag: json.task.tag,
            pri: json.task.priority,
            status: json.task.status,
            dueIso: json.task.due_at,
            persistedPersonal: true,
          },
          ...prev,
        ]);
        setNewTitle("");
      }
    } catch {
      setTaskError("Network error while saving task");
    } finally {
      setSavingTask(false);
    }
  }

  async function handleToggleTask(task: DashboardTaskItem, checked: boolean) {
    const nextStatus = checked ? "done" : "todo";
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );
    if (!task.persistedPersonal) return;

    try {
      const res = await fetch("/api/student/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: task.id, status: nextStatus }),
      });
      if (!res.ok) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === task.id ? { ...t, status: task.status } : t
          )
        );
      }
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t))
      );
    }
  }

  async function handleCycleTaskStatus(task: DashboardTaskItem) {
    if (!task.persistedPersonal) return;
    const order: DashboardTaskItem["status"][] = [
      "todo",
      "progress",
      "review",
      "done",
    ];
    const idx = order.indexOf(task.status);
    const nextStatus = order[(idx + 1) % order.length] ?? "todo";
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );
    if (nextStatus === "done") {
      window.dispatchEvent(
        new CustomEvent("ttsp:sound", { detail: "success" })
      );
    }
    try {
      const res = await fetch("/api/student/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: task.id, status: nextStatus }),
      });
      if (!res.ok) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === task.id ? { ...t, status: task.status } : t
          )
        );
      }
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t))
      );
    }
  }

  function startEditTask(task: DashboardTaskItem) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditPri(task.pri);
  }

  async function saveEditTask(taskId: string) {
    const clean = editTitle.trim();
    if (!clean) return;
    const prevTasks = tasks;
    setTasks((curr) =>
      curr.map((t) =>
        t.id === taskId ? { ...t, title: clean, pri: editPri } : t
      )
    );
    setEditingId(null);

    try {
      const res = await fetch("/api/student/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: taskId,
          title: clean,
          priority: editPri,
        }),
      });
      if (!res.ok) {
        setTasks(prevTasks);
        setTaskError("Failed to update study task in database");
      }
    } catch {
      setTasks(prevTasks);
      setTaskError("Network error updating task");
    }
  }

  async function handleDeleteTask(taskId: string) {
    const prevTasks = tasks;
    setTasks((curr) => curr.filter((t) => t.id !== taskId));
    window.dispatchEvent(new CustomEvent("ttsp:sound", { detail: "delete" }));
    try {
      const res = await fetch("/api/student/tasks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: taskId }),
      });
      if (!res.ok) {
        setTasks(prevTasks);
        setTaskError("Failed to delete study task");
      }
    } catch {
      setTasks(prevTasks);
      setTaskError("Network error deleting study task");
    }
  }

  return (
    <div className="space-y-6">
      {/* Row 1: 3D Learning Solar System Hero + Live Campus Weather & Focus Timer */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* 3D Interactive Tech Titans Solar System Card */}
        <article className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#070D17] text-white shadow-md xl:col-span-8 min-h-[320px] flex flex-col justify-between">
          <div className="absolute inset-0 z-0 opacity-90">
            <SolarSystemOrbit className="w-full h-full" interactive />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#060B14]/90 via-[#060B14]/55 to-transparent"
          />

          <div className="relative z-10 p-6 sm:p-7 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-400/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              8-Track Learning Orbit · Interactive 3D
            </div>
            <h2 className="mt-3.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Your Tech Titans Command Deck
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Every planet represents one of Tech Titans Pakistan&apos;s 8
              career programs. Move your cursor to tilt the orbit, launch your
              structured Learning Plan, or vote in live cohort polls.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5 px-6 pb-6 sm:px-7">
            <Link href="/app/courses">
              <UiverseButton type="button">
                <BookOpen className="h-4 w-4" />
                Explore Courses
              </UiverseButton>
            </Link>
            <Link
              href="/app/plan"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20"
            >
              <ListChecks className="h-4 w-4 text-emerald-300" />
              Learning Plan
            </Link>
            <Link
              href="/app/polls"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20"
            >
              <BarChart3 className="h-4 w-4 text-sky-300" />
              Live Polls
            </Link>
            <button
              type="button"
              onClick={() =>
                setShowcaseMode((m) => (m === "closed" ? "campus3d" : "closed"))
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 backdrop-blur-md hover:bg-emerald-500/25 cursor-pointer"
            >
              <Waves className="h-4 w-4" />
              {showcaseMode === "closed"
                ? "3D Campus & Shader Studio"
                : "Hide 3D Campus Studio"}
            </button>
          </div>
        </article>

        {/* Right Column: Live PKT Campus Weather + Study Focus Stopwatch */}
        <div className="flex flex-col justify-between gap-4 xl:col-span-4">
          <div className="flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white/80 p-3 shadow-xs">
            <UiverseWeatherCard />
          </div>

          {/* Tactile Focus Sprint Timer */}
          <article className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0090D0]">
                  Deep Work Timer
                </span>
                <p className="mt-0.5 font-mono text-2xl font-semibold tracking-tight text-[#0B0F14]">
                  {formatStopwatch(focusSeconds)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFocusRunning((r) => !r)}
                  aria-label={
                    focusRunning ? "Pause study timer" : "Start study timer"
                  }
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-xs cursor-pointer ${
                    focusRunning
                      ? "bg-amber-500 hover:bg-amber-600"
                      : "bg-[#17996A] hover:bg-[#106E4D]"
                  }`}
                >
                  {focusRunning ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFocusRunning(false);
                    setFocusSeconds(0);
                  }}
                  aria-label="Reset study timer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-[#F7F7F7] text-slate-600 hover:text-[#0B0F14] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* Optional Expandable Interactive Media Showcase (ScrollExpandMedia + WaterRippleImage) */}
      {showcaseMode !== "closed" && (
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#0B0F14]">
                Tech Titans 3D Architecture &amp; Interactive Shader Studio
              </h3>
              <p className="text-xs text-slate-500">
                Explore bespoke 3D renders of Tech Titans Innovation Campus, the
                Cyber &amp; AI Lab, and interactive WebGL shaders.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowcaseMode("campus3d")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  showcaseMode === "campus3d"
                    ? "bg-[#0090D0] text-white"
                    : "border border-slate-200 bg-[#F7F7F7] text-slate-700"
                }`}
              >
                3D Campus Renders
              </button>
              <button
                type="button"
                onClick={() => setShowcaseMode("expand")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  showcaseMode === "expand"
                    ? "bg-[#0090D0] text-white"
                    : "border border-slate-200 bg-[#F7F7F7] text-slate-700"
                }`}
              >
                Scroll Expand Hero
              </button>
              <button
                type="button"
                onClick={() => setShowcaseMode("ripple")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  showcaseMode === "ripple"
                    ? "bg-[#17996A] text-white"
                    : "border border-slate-200 bg-[#F7F7F7] text-slate-700"
                }`}
              >
                WebGL Water Ripple
              </button>
              <button
                type="button"
                onClick={() => setShowcaseMode("closed")}
                aria-label="Close media studio"
                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showcaseMode === "campus3d" ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  src: "/campus/innovation-campus-3d.jpg",
                  badge: "Flagship Building · 3D Render",
                  title: "Tech Titans Innovation Campus",
                  desc: "Curved glass-and-steel innovation hub connecting learners across Pakistan.",
                },
                {
                  src: "/campus/cyber-ai-lab-3d.jpg",
                  badge: "SOC & AI Studio · 3D Render",
                  title: "Cybersecurity & AI Automation Lab",
                  desc: "Dedicated research workstations for defense simulations and agentic workflows.",
                },
                {
                  src: "/campus/grand-auditorium-3d.jpg",
                  badge: "Executive Forum · 3D Render",
                  title: "Grand Auditorium & Media Hub",
                  desc: "Terraced timber amphitheater for CHRMP, CODP, Marketing, and Creative cohorts.",
                },
              ].map((card) => (
                <div
                  key={card.src}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#0B0F14]"
                >
                  <div className="relative h-52 w-full overflow-hidden">
                    <Image
                      src={card.src}
                      alt={card.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#060B12]/90 via-[#060B12]/30 to-transparent"
                    />
                    <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200 backdrop-blur-md">
                      {card.badge}
                    </span>
                    <div className="absolute bottom-3 left-3.5 right-3.5">
                      <h4 className="text-sm font-semibold text-white">
                        {card.title}
                      </h4>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                        {card.desc}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : showcaseMode === "expand" ? (
            <ScrollExpandMedia
              mediaType="image"
              mediaSrc="/campus/innovation-campus-3d.jpg"
              bgImageSrc="/campus/grand-auditorium-3d.jpg"
              title="Connecting Pakistan Tech"
              date={profile.student_code ?? "Tech Titans Campus"}
              scrollToExpand="Use slider below to expand 3D campus render"
              lockPageScroll={false}
            >
              <div className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-5 text-sm text-slate-700">
                Collaborate across Cybersecurity, AI Automation, Design, Video
                Editing, HR, OD, Recruitment, and Marketing cohorts in one
                unified workspace.
              </div>
            </ScrollExpandMedia>
          ) : (
            <div className="h-[380px] w-full overflow-hidden rounded-2xl">
              <WaterRippleImage
                src="/campus/innovation-campus-3d.jpg"
                showControls
                className="h-full w-full"
              />
            </div>
          )}
        </section>
      )}

      {/* Row 2: 4 Real Database Metric Plates */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/app/courses"
          className="tt-glass-card group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:border-[#0090D0]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Active Enrollments
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0090D0]/10 text-[#0090D0]">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#0B0F14]">
            {enrollments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {enrollments.length > 0
              ? `${enrollments[0]?.cohort_name}`
              : `${courses.length} official programs available`}
          </p>
        </Link>

        <Link
          href="/app/attendance"
          className="tt-glass-card group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:border-[#17996A]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Attendance Rate
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#17996A]/12 text-[#17996A]">
              <ClipboardCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#0B0F14]">
            {attendance.percentage !== null ? `${attendance.percentage}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {attendance.total > 0
              ? `${attendance.presentOrLate} of ${attendance.total} sessions · Target ≥ 75%`
              : "No sessions recorded yet · Target ≥ 75%"}
          </p>
        </Link>

        <Link
          href="/app/assignments"
          className="tt-glass-card group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:border-[#0090D0]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Open Tasks &amp; Submissions
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-500/12 text-amber-600">
              <FileText className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#0B0F14]">
            {openTasksCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {tasks.length} total personal tasks &amp; cohort assignments
          </p>
        </Link>

        <Link
          href="/app/certificates"
          className="tt-glass-card group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:border-[#17996A]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Verified Certificates
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#17996A]/12 text-[#106E4D]">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#0B0F14]">
            {certificatesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Issued with public verification code
          </p>
        </Link>
      </div>

      {/* Row 3: Personal Study Tasks (DB Create / Edit / Toggle / Delete) + Schedule & Notices */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Study Tasks & Assignments Manager */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#0B0F14]">
                Study Milestones &amp; Assignments
              </h2>
              <p className="text-xs text-slate-500">
                Synced live with your Supabase account — add, edit, complete, or
                delete tasks anytime.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "open", label: "Open" },
                  { id: "done", label: "Done" },
                  { id: "assignments", label: "Assignments" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTaskFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                    taskFilter === tab.id
                      ? "bg-[#0090D0] text-white"
                      : "bg-[#F7F7F7] text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Add Task Form using UiverseInput + UiverseButton */}
          <form
            onSubmit={handleAddTask}
            className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-4 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-6">
              <UiverseInput
                label="Add a personal study goal or milestone..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                maxLength={160}
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Program Tag
              </label>
              <select
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0B0F14]"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.title}>
                    {c.title}
                  </option>
                ))}
                <option value="General Study">General Study</option>
              </select>
            </div>
            <div className="flex items-center gap-2 sm:col-span-3">
              <select
                value={newPri}
                onChange={(e) =>
                  setNewPri(e.target.value as "low" | "med" | "high")
                }
                aria-label="Task priority"
                className="w-20 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-medium text-[#0B0F14]"
              >
                <option value="high">High</option>
                <option value="med">Med</option>
                <option value="low">Low</option>
              </select>
              <button
                type="submit"
                disabled={savingTask || !newTitle.trim()}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#0090D0] px-3 py-2 text-xs font-semibold text-white hover:bg-[#007BB3] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>

          {taskError && (
            <p className="mt-2 text-xs font-medium text-red-600">{taskError}</p>
          )}

          {/* Task List */}
          <div className="mt-4 space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
            {filteredTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No milestones in this view yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create a personal study task above or open your{" "}
                  <Link
                    href="/app/plan"
                    className="font-semibold text-[#0090D0] hover:underline"
                  >
                    Learning Plan
                  </Link>
                  .
                </p>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isDone = task.status === "done";
                const isEditing = editingId === task.id;
                return (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#F7F7F7] px-4 py-3 transition hover:border-[#0090D0]/30"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <UiverseCheckbox
                        checked={isDone}
                        variant={prefs.checkboxStyle}
                        ariaLabel={`Mark ${task.title} as ${isDone ? "incomplete" : "complete"}`}
                        onChange={(checked) => handleToggleTask(task, checked)}
                      />

                      {isEditing ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0B0F14]"
                          />
                          <select
                            value={editPri}
                            onChange={(e) =>
                              setEditPri(
                                e.target.value as "low" | "med" | "high"
                              )
                            }
                            className="rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-xs"
                          >
                            <option value="high">High</option>
                            <option value="med">Med</option>
                            <option value="low">Low</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => saveEditTask(task.id)}
                            aria-label="Save task edit"
                            className="rounded-lg bg-[#17996A] p-1.5 text-white hover:bg-[#106E4D] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel task edit"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-medium ${
                              isDone
                                ? "line-through text-slate-400"
                                : "text-[#0B0F14]"
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[#0090D0]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0090D0]">
                              {task.tag}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                task.pri === "high"
                                  ? "bg-red-500/12 text-red-600"
                                  : task.pri === "med"
                                    ? "bg-amber-500/12 text-amber-700"
                                    : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {task.pri}
                            </span>
                            {task.dueIso && (
                              <span className="font-mono text-[10px] text-slate-500">
                                Due {formatPktDate(task.dueIso)}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {task.persistedPersonal && !isEditing && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCycleTaskStatus(task)}
                          title="Click to cycle status (Todo → In Progress → Review → Done)"
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase cursor-pointer ${
                            task.status === "done"
                              ? "bg-[#17996A]/15 text-[#106E4D]"
                              : task.status === "progress"
                                ? "bg-[#0090D0]/15 text-[#0090D0]"
                                : task.status === "review"
                                  ? "bg-amber-500/15 text-amber-700"
                                  : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {task.status === "progress" ? "In Progress" : task.status}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditTask(task)}
                          title="Edit task"
                          aria-label={`Edit ${task.title}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#0090D0] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          data-sound="delete"
                          onClick={() => handleDeleteTask(task.id)}
                          title="Delete task from database"
                          aria-label={`Delete ${task.title}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                    {!task.persistedPersonal && (
                      <Link
                        href="/app/assignments"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0090D0] hover:underline"
                      >
                        Submit →
                      </Link>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Upcoming PKT Schedule / Quizzes + Announcements */}
        <div className="space-y-6 xl:col-span-5">
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#0090D0]" />
                <h2 className="text-base font-semibold text-[#0B0F14]">
                  Upcoming Sessions &amp; Quizzes
                </h2>
              </div>
              <Link
                href="/app/schedule"
                className="text-xs font-semibold text-[#0090D0] hover:underline"
              >
                Full Calendar →
              </Link>
            </div>

            <div className="mt-4 space-y-2.5">
              {sessions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center">
                  <p className="text-xs font-medium text-slate-600">
                    No live sessions or quizzes scheduled yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Published cohort sessions and PKT exam dates appear here
                    automatically.
                  </p>
                </div>
              ) : (
                sessions.slice(0, 4).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#F7F7F7] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-[#17996A]/12 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#106E4D]">
                          {s.kind ?? s.mode}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {formatPktDate(s.starts_at)} PKT
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-[#0B0F14] sm:text-sm">
                        {s.title}
                      </p>
                    </div>
                    {s.meeting_url && (
                      <a
                        href={s.meeting_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0090D0] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#007BB3]"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Join
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#17996A]" />
                <h2 className="text-base font-semibold text-[#0B0F14]">
                  Official Announcements
                </h2>
              </div>
              <Link
                href="/app/notifications"
                className="text-xs font-semibold text-[#0090D0] hover:underline"
              >
                Inbox →
              </Link>
            </div>

            <div className="mt-4 space-y-2.5">
              {announcements.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center">
                  <p className="text-xs font-medium text-slate-600">
                    No announcements posted yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Updates from Tech Titans Pakistan and cohort instructors
                    appear here.
                  </p>
                </div>
              ) : (
                announcements.slice(0, 3).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#0B0F14] sm:text-sm">
                        {a.title}
                      </p>
                      {a.pinned && (
                        <span className="rounded-full bg-[#0090D0]/12 px-2 py-0.5 text-[10px] font-semibold text-[#0090D0]">
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {a.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Row 4: Official Tech Titans Programs Grid (Synced Cover Photography) */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#0B0F14]">
              Tech Titans Career Tracks
            </h2>
            <p className="text-xs text-slate-500">
              Direct access to course materials, Google Drive resources, and
              learning plans.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/app/materials"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F7F7F7] px-3.5 py-2 text-xs font-semibold text-[#0B0F14] hover:bg-slate-100"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[#17996A]" />
              Materials Library
            </Link>
            <Link
              href="/app/courses"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0090D0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#007BB3]"
            >
              View All {courses.length} Courses
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {courses.slice(0, 4).map((course) => {
            const media = getCourseMedia(
              course.slug,
              course.title,
              course.image_url
            );
            const isUnsplash = media.imageUrl.includes("images.unsplash.com");
            return (
              <Link
                key={course.id}
                href="/app/courses"
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F7F7F7] transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative h-32 w-full overflow-hidden bg-[#0B0F14]">
                  <Image
                    src={media.imageUrl}
                    alt={media.alt}
                    fill
                    unoptimized={!isUnsplash}
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0B0F14]/80 via-[#0B0F14]/20 to-transparent"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-[#0B0F14]/75 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white backdrop-blur-md">
                    {media.category}
                  </span>
                  <p className="absolute bottom-2.5 left-3 right-3 text-sm font-semibold leading-snug text-white">
                    {course.title}
                  </p>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Clock className="h-3 w-3 text-[#0090D0]" />
                    {course.duration_weeks
                      ? `${course.duration_weeks} wks`
                      : "Official Track"}
                  </span>
                  <span className="font-semibold text-[#0090D0]">
                    Explore →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default UnifiedStudentDashboard;
