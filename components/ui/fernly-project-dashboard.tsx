"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from "framer-motion";
import {
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Ellipsis,
  ExternalLink,
  Flag,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Moon,
  Palette,
  Pause,
  Play,
  Plus,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Square,
  SquareCheckBig,
  Sun,
  Trash2,
  UserRound,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";
import { Sidebar, SidebarBody } from "@/components/ui/sidebar";
import { NotificationBell } from "@/components/shared/NotificationBell";
import { AccountSettingsMenu } from "@/components/layout/AccountSettingsMenu";
import { TechTitansAssistant } from "@/components/chat/TechTitansAssistant";
import {
  applyPreferencesToDocument,
  readCachedPreferences,
  resolveEffectiveDark,
  type PortalPreferences,
} from "@/lib/preferences";
import type { UserProfile } from "@/lib/rbac/roles";

/* ------------------------------------------------------------------ types */

type View = "dashboard" | "tasks" | "calendar" | "courses" | "settings";
type Theme = "light" | "dark";
type Status = "todo" | "progress" | "review" | "done";
type Pri = "high" | "med" | "low";
type TaskFilter = "all" | "high" | "week";

export interface PortalTaskItem {
  id: string;
  title: string;
  tag: string;
  pri: Pri;
  status: Status;
  dueIso: string | null;
  prog: number;
  persistedPersonal?: boolean;
}

export interface PortalCourseItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration_weeks: number | null;
  status: string;
}

export interface PortalEnrollmentItem {
  id: string;
  status: string;
  start_date: string;
  end_date: string;
  cohort_name: string;
  course_title: string;
}

export interface PortalSessionItem {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  mode: string;
  meeting_url: string | null;
}

export interface PortalAnnouncementItem {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  publish_at: string;
}

export interface FernlyDashboardProps {
  profile: UserProfile;
  courses: PortalCourseItem[];
  enrollments: PortalEnrollmentItem[];
  sessions: PortalSessionItem[];
  initialTasks: PortalTaskItem[];
  announcements: PortalAnnouncementItem[];
  attendance: {
    total: number;
    presentOrLate: number;
    percentage: number | null;
  };
  certificatesCount: number;
  unreadNotifications: number;
  accent?: string;
  theme?: Theme;
  className?: string;
}

/* ---------------------------------------------------------------- constants */

const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const E_P4: [number, number, number, number] = [0.16, 1, 0.3, 1];
const E_IN: [number, number, number, number] = [0.4, 0, 1, 1];

const STATUSES: { id: Status; label: string; dot: string }[] = [
  { id: "todo", label: "To do", dot: "var(--fy-hatch)" },
  { id: "progress", label: "In progress", dot: "#b7791f" },
  { id: "review", label: "Submitted", dot: "#0090d0" },
  { id: "done", label: "Completed", dot: "#17996a" },
];

const PRI_LABEL: Record<Pri, string> = { high: "High", med: "Medium", low: "Low" };

const ACCENTS: { id: string; label: string; hex: string }[] = [
  { id: "#0090d0", label: "Tech Titans Blue", hex: "#0090d0" },
  { id: "#17996a", label: "Tech Titans Green", hex: "#17996a" },
  { id: "#106e4d", label: "Deep Emerald", hex: "#106e4d" },
  { id: "#1f4fa8", label: "Cobalt", hex: "#1f4fa8" },
];

interface NavItem {
  id: View;
  label: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { id: string; label: string; items: NavItem[] }[] = [
  {
    id: "menu",
    label: "Portal",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "tasks", label: "Assignments", icon: SquareCheckBig },
      { id: "calendar", label: "Schedule", icon: CalendarDays },
      { id: "courses", label: "Courses", icon: BookOpen },
    ],
  },
  {
    id: "general",
    label: "Account",
    items: [{ id: "settings", label: "Settings", icon: Settings }],
  },
];
const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/* ---------------------------------------------------------------- helpers */

const noon = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};
const dayOffset = (base: Date, n: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
};
const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseIso = (k: string) => new Date(`${k}T12:00:00`);

const fmtShort = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  month: "short",
  day: "numeric",
});
const fmtMonth = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  month: "long",
  year: "numeric",
});
const fmtDow = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  weekday: "long",
});
const fmtDowShort = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  weekday: "short",
});
const fmtDayLong = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  month: "long",
  day: "numeric",
});
const fmtTimePKT = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const hms = (s: number) =>
  [s / 3600, (s % 3600) / 60, s % 60]
    .map((v) => String(Math.floor(v)).padStart(2, "0"))
    .join(":");

function moveTask(
  list: PortalTaskItem[],
  id: string,
  status: Status,
  before: string | null
) {
  const t = list.find((x) => x.id === id);
  if (!t) return list;
  const rest = list.filter((x) => x.id !== id);
  const moved = { ...t, status };
  const at = before ? rest.findIndex((x) => x.id === before) : -1;
  if (at < 0) return [...rest, moved];
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

/* ----------------------------------------------------------------- styles */

const STYLE = `
.fy-root{
  --fy-950:color-mix(in srgb,var(--fy-a) 46%,#06131f);
  --fy-800:color-mix(in srgb,var(--fy-a) 78%,#071b2d);
  --fy-700:var(--fy-a);
  --fy-600:color-mix(in oklab,var(--fy-a) 88%,#fff);
  --fy-400:color-mix(in oklab,var(--fy-a) 58%,#fff);
  --fy-100:color-mix(in oklab,var(--fy-a) 12%,#fff);
  --background:#eef2f5;
  --muted:#f7f7f7;
  --card:#ffffff;
  --card-foreground:#0b0f14;
  --foreground:#0b0f14;
  --muted-foreground:#475569;
  --border:#e2e8f0;
  --ring:var(--fy-600);
  --fy-faint:#64748b;
  --fy-hatch:#94a3b8;
  --fy-text:var(--fy-800);
  --fy-mark:var(--fy-700);
  --fy-strong:var(--fy-950);
  --fy-line:var(--fy-700);
  --fy-soft:var(--fy-100);
  --fy-mark-bg:rgba(0,144,208,0.18);
  --fy-amber:#b7791f;
  --fy-amber-bg:#fdf3e2;
  --fy-rose:#c53030;
  --fy-rose-bg:#fdeceb;
  --fy-green:#17996a;
  --fy-green-bg:rgba(23,153,106,0.12);
  --fy-shadow:0 1px 2px rgb(11 15 20/.04),0 8px 24px -12px rgb(11 15 20/.10);
  --fy-pop:0 0 0 1px var(--border),0 24px 60px -20px rgb(11 15 20/.32);
  --fy-deep:#0b1a28;
  --fy-swirl:color-mix(in srgb,var(--fy-400) 24%,transparent);
  font-family:var(--font-inter),ui-sans-serif,system-ui,-apple-system,sans-serif;
  font-size:15px;line-height:1.45;color:var(--foreground);background:var(--background);
  font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;color-scheme:light;
}
.fy-root.fy-dark{
  --background:#0a0e13;
  --muted:#10161e;
  --card:#161f2a;
  --card-foreground:#f1f5f9;
  --foreground:#f1f5f9;
  --muted-foreground:#94a3b8;
  --border:#233040;
  --fy-faint:#8a9bb0;
  --fy-hatch:#55667a;
  --fy-text:var(--fy-400);
  --fy-mark:var(--fy-400);
  --fy-strong:color-mix(in oklab,var(--fy-400) 42%,#f1f5f9);
  --fy-line:color-mix(in oklab,var(--fy-400) 65%,transparent);
  --fy-soft:color-mix(in oklab,var(--fy-a) 22%,#161f2a);
  --fy-mark-bg:color-mix(in oklab,var(--fy-a) 40%,transparent);
  --fy-amber:#f0b45a;--fy-amber-bg:rgb(240 180 90/.12);
  --fy-rose:#f39191;--fy-rose-bg:rgb(243 145 145/.12);
  --fy-green:#34d399;--fy-green-bg:rgb(23 153 106/.18);
  --fy-shadow:0 1px 2px rgb(0 0 0/.3),0 14px 30px -16px rgb(0 0 0/.7);
  --fy-pop:0 0 0 1px var(--border),0 24px 60px -20px rgb(0 0 0/.8);
  color-scheme:dark;
}
.fy-root h1,.fy-root h2,.fy-root h3{font-family:var(--font-outfit),var(--font-inter),sans-serif}
.fy-focus:focus-visible{outline:none;box-shadow:0 0 0 3px var(--card),0 0 0 5px var(--fy-600)}
.fy-focus-in:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--fy-600)}
.fy-scroll{scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--fy-hatch) 55%,transparent) transparent}
.fy-primary{color:#ffffff;background:linear-gradient(180deg,var(--fy-700),var(--fy-800))}
.fy-primary:hover{background:linear-gradient(180deg,var(--fy-600),var(--fy-700))}
.fy-ghost{color:var(--foreground);background:var(--card);box-shadow:inset 0 0 0 1.5px var(--border)}
.fy-ghost:hover{background:var(--fy-soft)}
.fy-hero{color:#ffffff;background:linear-gradient(135deg,var(--fy-700) 0%,var(--fy-950) 100%);box-shadow:0 14px 30px -16px color-mix(in srgb,var(--fy-950) 65%,transparent)}
.fy-swirl{position:relative;isolation:isolate;overflow:hidden;color:#f1f5f9;background:linear-gradient(145deg,var(--fy-950) 0%,#106e4d 100%)}
.fy-grid{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr));
  grid-template-areas:"s1 s2" "s3 s4" "an an" "re re" "pr pr" "tm tm" "pg pg" "tr tr"}
.fy-side{display:contents}
@media (min-width:768px){.fy-grid{gap:16px;grid-template-areas:"s1 s2" "s3 s4" "an an" "re pr" "tm tm" "pg tr"}}
@media (min-width:1280px){
  .fy-grid{grid-template-columns:repeat(12,minmax(0,1fr));grid-template-areas:
    "s1 s1 s1 s2 s2 s2 s3 s3 s3 s4 s4 s4"
    "an an an an an an re re re sd sd sd"
    "tm tm tm tm tm pg pg pg pg sd sd sd";flex:1}
  .fy-side{display:flex;flex-direction:column;gap:16px;grid-area:sd;min-width:0}
  .fy-side>.fy-grow{flex:1}
}
.fy-kanban{display:grid;gap:14px;grid-template-columns:repeat(4,84%);align-items:start;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x mandatory}
.fy-kanban>*{scroll-snap-align:start}
@media (min-width:768px){.fy-kanban{gap:16px;grid-template-columns:repeat(4,minmax(204px,1fr))}}
.fy-cal{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);grid-template-areas:"month" "agenda" "next"}
@media (min-width:768px){.fy-cal{gap:16px;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"month month" "agenda next"}}
@media (min-width:1280px){.fy-cal{grid-template-columns:minmax(0,2fr) minmax(280px,1fr);grid-template-rows:auto 1fr;grid-template-areas:"month agenda" "month next";flex:1}}
.fy-set{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);align-items:start}
@media (min-width:768px){.fy-set{gap:16px;grid-template-columns:220px minmax(0,1fr)}}
@media (min-width:1280px){.fy-set{grid-template-columns:250px minmax(0,1fr);max-width:1040px}}
@media (prefers-reduced-motion:reduce){.fy-root *,.fy-root *::before,.fy-root *::after{transition-duration:.01ms!important;animation:none!important}}
`;

/* ---------------------------------------------------------------- variants */

const viewV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.06 } },
  exit: { opacity: 0, y: 10, transition: { duration: 0.18, ease: E_IN } },
};
const cardV: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.99 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: E_OUT } },
};

/* ------------------------------------------------------------------ atoms */

function Magnetic({
  children,
  className = "",
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick: () => void;
}) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 26, mass: 0.6 });
  const y = useSpring(my, { stiffness: 260, damping: 26, mass: 0.6 });
  return (
    <motion.button
      type="button"
      onClick={onClick}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left - r.width / 2) * 0.22);
        my.set((e.clientY - r.top - r.height / 2) * 0.25);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={`fy-focus inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium transition-colors duration-200 cursor-pointer ${className}`}
    >
      {children}
    </motion.button>
  );
}

function ViewHead({
  title,
  sub,
  id,
  children,
}: {
  title: string;
  sub: string;
  id: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4 px-1 sm:mb-6 sm:px-0">
      <div>
        <h1
          id={id}
          className="text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] sm:text-[34px]"
        >
          {title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">{sub}</p>
      </div>
      {children ? <div className="flex flex-wrap gap-2.5">{children}</div> : null}
    </div>
  );
}

function Card({
  children,
  className = "",
  area,
  label,
  lift,
}: {
  children: ReactNode;
  className?: string;
  area?: string;
  label?: string;
  lift?: boolean;
}) {
  return (
    <motion.section
      variants={cardV}
      aria-label={label}
      whileHover={
        lift ? { y: -3, transition: { duration: 0.3, ease: E_OUT } } : undefined
      }
      style={area ? { gridArea: area } : undefined}
      className={`relative min-w-0 rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-[18px] shadow-[var(--fy-shadow)] sm:p-5 ${className}`}
    >
      {children}
    </motion.section>
  );
}

function Digit({ d }: { d: number }) {
  return (
    <span className="inline-block h-[1.15em] overflow-hidden leading-[1.15]">
      <motion.span
        className="grid"
        initial={{ y: "0%" }}
        animate={{ y: `${-d * 10}%` }}
        transition={{ duration: 0.45, ease: E_OUT }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="h-[1.15em]">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function AttendanceGauge({
  percentage,
  total,
}: {
  percentage: number | null;
  total: number;
}) {
  const val = percentage ?? 0;
  const D = "M32 120a98 98 0 0 1 196 0";
  return (
    <div className="relative mx-auto mt-3 grid w-full max-w-[260px] flex-1 place-items-end">
      <svg
        viewBox="0 0 260 142"
        className="h-auto w-full overflow-visible"
        aria-hidden="true"
      >
        <path
          d={D}
          pathLength={100}
          fill="none"
          strokeWidth={36}
          strokeLinecap="round"
          style={{ stroke: "var(--muted)" }}
        />
        <motion.path
          d={D}
          pathLength={100}
          fill="none"
          strokeWidth={36}
          strokeLinecap="round"
          style={{ stroke: "var(--fy-green)" }}
          initial={{ strokeDasharray: "0 100" }}
          animate={{ strokeDasharray: `${val} 100` }}
          transition={{ duration: 0.9, ease: E_P4 }}
        />
      </svg>
      <p className="absolute inset-x-0 bottom-0 grid justify-items-center">
        <span className="text-[40px] font-semibold leading-none tracking-[-0.04em]">
          {total > 0 ? `${val}%` : "—"}
        </span>
        <span className="mt-1 text-xs text-[var(--muted-foreground)]">
          {total > 0 ? "Target ≥ 75%" : "No attendance yet"}
        </span>
      </p>
    </div>
  );
}

/* ----------------------------------------------------------- dashboard view */

function DashboardView({
  profile,
  q,
  courses,
  enrollments,
  sessions,
  tasks,
  announcements,
  attendance,
  certificatesCount,
  elapsed,
  running,
  onTracker,
  onNewTask,
  onGo,
}: {
  profile: UserProfile;
  q: string;
  courses: PortalCourseItem[];
  enrollments: PortalEnrollmentItem[];
  sessions: PortalSessionItem[];
  tasks: PortalTaskItem[];
  announcements: PortalAnnouncementItem[];
  attendance: { total: number; presentOrLate: number; percentage: number | null };
  certificatesCount: number;
  elapsed: number;
  running: boolean;
  onTracker: (a: "toggle" | "stop") => void;
  onNewTask: () => void;
  onGo: (v: View) => void;
}) {
  const nextSession = sessions[0] ?? null;
  const digits = hms(elapsed).replace(/:/g, "").split("").map(Number);
  const filteredCourses = courses.filter(
    (c) => !q || c.title.toLowerCase().includes(q)
  );
  const completedTasks = tasks.filter((t) => t.status === "done").length;

  return (
    <>
      <ViewHead
        title={`Welcome, ${profile.full_name || "Student"}`}
        sub={`Tech Titans Student Portal${profile.student_code ? ` · ${profile.student_code}` : ""} · All dates in Asia/Karachi (PKT)`}
        id="fy-h-dashboard"
      >
        <Magnetic className="fy-primary" onClick={onNewTask}>
          <Plus className="h-4 w-4" />
          Add Study Task
        </Magnetic>
        <Magnetic className="fy-ghost" onClick={() => onGo("courses")}>
          <BookOpen className="h-4 w-4" />
          Browse Courses
        </Magnetic>
      </ViewHead>

      <div className="fy-grid">
        {/* KPI 1 — Enrolled Cohorts (Hero brand card) */}
        <Card area="s1" lift className="fy-hero border-0 flex min-h-[150px] flex-col">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-[15px] font-medium">Enrolled Cohorts</h2>
            <button
              type="button"
              onClick={() => onGo("courses")}
              aria-label="Open courses"
              className="fy-focus grid h-8 w-8 place-items-center rounded-full bg-white/95 text-[var(--fy-950)] transition-transform hover:rotate-45 cursor-pointer"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mb-1.5 mt-auto pt-3 text-[42px] font-semibold leading-none tracking-[-0.04em]">
            {enrollments.length}
          </p>
          <p className="text-xs text-white/80">
            {courses.length} official Tech Titans programs
          </p>
        </Card>

        {/* KPI 2 — Attendance */}
        <Card area="s2" lift className="flex min-h-[150px] flex-col">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-[15px] font-medium">Attendance</h2>
            <Link
              href="/app/attendance"
              aria-label="Open attendance"
              className="fy-focus grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] hover:bg-[var(--fy-soft)]"
            >
              <ClipboardCheck className="h-4 w-4 text-[#17996a]" />
            </Link>
          </div>
          <p className="mb-1.5 mt-auto pt-3 text-[42px] font-semibold leading-none tracking-[-0.04em]">
            {attendance.percentage !== null ? `${attendance.percentage}%` : "—"}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {attendance.total > 0
              ? `${attendance.presentOrLate}/${attendance.total} sessions attended`
              : "No sessions marked yet"}
          </p>
        </Card>

        {/* KPI 3 — Assignments & Tasks */}
        <Card area="s3" lift className="flex min-h-[150px] flex-col">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-[15px] font-medium">Assignments</h2>
            <button
              type="button"
              onClick={() => onGo("tasks")}
              aria-label="Open assignments board"
              className="fy-focus grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] hover:bg-[var(--fy-soft)] cursor-pointer"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mb-1.5 mt-auto pt-3 text-[42px] font-semibold leading-none tracking-[-0.04em]">
            {completedTasks}/{tasks.length}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {tasks.length === 0 ? "No assignments posted yet" : "Completed items"}
          </p>
        </Card>

        {/* KPI 4 — Certificates */}
        <Card area="s4" lift className="flex min-h-[150px] flex-col">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-[15px] font-medium">Certificates</h2>
            <Link
              href="/app/certificates"
              aria-label="Open certificates"
              className="fy-focus grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] hover:bg-[var(--fy-soft)]"
            >
              <Award className="h-4 w-4 text-[#0090d0]" />
            </Link>
          </div>
          <p className="mb-1.5 mt-auto pt-3 text-[42px] font-semibold leading-none tracking-[-0.04em]">
            {certificatesCount}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Verified Tech Titans credentials
          </p>
        </Card>

        {/* Active Enrollments / Academic Overview */}
        <Card area="an" className="flex flex-col" label="Active Enrollments">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
              My Enrollments
            </h2>
            <button
              type="button"
              onClick={() => onGo("courses")}
              className="text-xs font-semibold text-[var(--fy-text)] hover:underline cursor-pointer"
            >
              View all programs
            </button>
          </div>

          {enrollments.length === 0 ? (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--muted)] p-6 text-center">
              <GraduationCap
                className="h-7 w-7 text-[#0090d0]"
                strokeWidth={1.75}
              />
              <p className="mt-2 text-sm font-semibold">No active cohort yet</p>
              <p className="mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
                Once an administrator assigns you to a Tech Titans cohort, your
                course schedule, start/end dates, and syllabus progress will
                appear here.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {enrollments.map((en) => (
                <div
                  key={en.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--muted)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--fy-text)]">
                      {en.cohort_name}
                    </span>
                    <span className="rounded-full bg-[var(--fy-green-bg)] px-2 py-0.5 text-[11px] font-semibold capitalize text-[var(--fy-green)]">
                      {en.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{en.course_title}</p>
                  <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                    {en.start_date} — {en.end_date}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Next Live Class Reminder Card */}
        <Card area="re" className="flex flex-col" label="Next Class Session">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
            Next Class
          </h2>
          {nextSession ? (
            <>
              <p className="mt-4 text-lg font-semibold leading-snug text-[var(--fy-text)]">
                {nextSession.title}
              </p>
              <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">
                {fmtShort.format(new Date(nextSession.starts_at))} ·{" "}
                {fmtTimePKT.format(new Date(nextSession.starts_at))} (PKT)
              </p>
              {nextSession.meeting_url ? (
                <a
                  href={nextSession.meeting_url}
                  target="_blank"
                  rel="noreferrer"
                  className="fy-primary fy-focus mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-medium"
                >
                  <Video className="h-4 w-4" />
                  <span>Join Live Class</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onGo("calendar")}
                  className="fy-ghost fy-focus mt-auto h-11 w-full rounded-full text-sm font-medium cursor-pointer"
                >
                  View in Schedule
                </button>
              )}
            </>
          ) : (
            <div className="mt-4 flex flex-1 flex-col justify-between">
              <p className="text-sm text-[var(--muted-foreground)]">
                No live classes scheduled yet. Check your calendar once your
                instructor publishes sessions.
              </p>
              <button
                type="button"
                onClick={() => onGo("calendar")}
                className="fy-primary fy-focus mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-medium cursor-pointer"
              >
                <CalendarDays className="h-4 w-4" />
                Open Schedule
              </button>
            </div>
          )}
        </Card>

        {/* Right Side Rail: Tech Titans Programs + Study Timer */}
        <div className="fy-side">
          <Card area="pr" className="fy-grow flex flex-col" label="Tech Titans Programs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
                Programs ({courses.length})
              </h2>
              <button
                type="button"
                onClick={() => onGo("courses")}
                className="text-xs font-semibold text-[var(--fy-text)] hover:underline cursor-pointer"
              >
                All
              </button>
            </div>
            <ul className="fy-scroll mt-3.5 grid max-h-[240px] gap-2.5 overflow-y-auto pr-1">
              {filteredCourses.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-3 rounded-xl bg-[var(--muted)] px-3 py-2.5"
                >
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-[var(--fy-soft)] text-[var(--fy-text)]">
                    <BookOpen className="h-3.5 w-3.5" strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.title}</p>
                    <p className="text-[11px] text-[var(--fy-faint)]">
                      {c.duration_weeks
                        ? `${c.duration_weeks} weeks`
                        : "Syllabus pending owner upload"}
                    </p>
                  </div>
                </li>
              ))}
              {filteredCourses.length === 0 && (
                <li className="text-xs text-[var(--fy-faint)]">
                  No programs match your search.
                </li>
              )}
            </ul>
          </Card>

          <motion.section
            variants={cardV}
            style={{ gridArea: "tr" }}
            aria-label="Study focus timer"
            className="fy-swirl flex min-h-[192px] flex-col rounded-[20px] p-5 shadow-[var(--fy-shadow)]"
          >
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
              Study Timer
            </h2>
            <p
              role="timer"
              aria-label={`Study timer ${hms(elapsed)}`}
              className="mt-auto flex justify-center pt-2 text-[38px] font-semibold tracking-[-0.02em]"
            >
              <span aria-hidden="true" className="flex">
                {digits.map((d, i) => (
                  <span key={i} className="flex">
                    {i === 2 || i === 4 ? (
                      <span className="px-[0.02em]">:</span>
                    ) : null}
                    <Digit d={d} />
                  </span>
                ))}
              </span>
            </p>
            <div className="mt-3 flex justify-center gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onTracker("toggle")}
                aria-label={running ? "Pause study timer" : "Start study timer"}
                className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#0b1a28] cursor-pointer"
              >
                {running ? (
                  <Pause className="h-5 w-5" fill="currentColor" strokeWidth={0} />
                ) : (
                  <Play
                    className="h-5 w-5 translate-x-px"
                    fill="currentColor"
                    strokeWidth={0}
                  />
                )}
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onTracker("stop")}
                aria-label="Reset study timer"
                className="grid h-12 w-12 place-items-center rounded-full bg-[#c53030] text-white cursor-pointer"
              >
                <Square
                  className="h-4 w-4"
                  fill="currentColor"
                  strokeWidth={0}
                />
              </motion.button>
            </div>
          </motion.section>
        </div>

        {/* Announcements Card */}
        <Card area="tm" label="Announcements">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
              Announcements
            </h2>
            <Link
              href="/app/notifications"
              className="text-xs font-semibold text-[var(--fy-text)] hover:underline"
            >
              Notifications
            </Link>
          </div>
          {announcements.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-xs text-[var(--muted-foreground)]">
              No announcements published yet. Important updates from Tech Titans
              Pakistan will appear here.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {announcements.slice(0, 4).map((a) => (
                <li
                  key={a.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{a.title}</p>
                    {a.pinned && (
                      <span className="rounded-full bg-[var(--fy-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fy-text)]">
                        Pinned
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]">
                    {a.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Attendance Progress Gauge */}
        <Card area="pg" className="flex flex-col" label="Attendance Progress">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
            Attendance Health
          </h2>
          <AttendanceGauge
            percentage={attendance.percentage}
            total={attendance.total}
          />
          <div className="mt-4 flex justify-center gap-4 text-xs text-[var(--muted-foreground)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#17996a]" />
              Attended
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[var(--muted)] border border-[var(--border)]" />
              Remaining
            </span>
          </div>
        </Card>
      </div>
    </>
  );
}

/* -------------------------------------------------------------- kanban view */

function TasksView({
  q,
  tasks,
  setTasks,
  onNewTask,
  onToast,
}: {
  q: string;
  tasks: PortalTaskItem[];
  setTasks: Dispatch<SetStateAction<PortalTaskItem[]>>;
  onNewTask: () => void;
  onToast: (m: string) => void;
}) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [menu, setMenu] = useState<string | null>(null);
  const [drag, setDrag] = useState<{
    id: string;
    w: number;
    dropping: boolean;
  } | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    id: string;
    pointerId: number;
    sx: number;
    sy: number;
    offX: number;
    offY: number;
    w: number;
    active: boolean;
    from: Status;
    key: string;
  } | null>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);

  const shown = tasks.filter((t) => {
    if (filter === "high" && t.pri !== "high") return false;
    if (filter === "week" && !t.dueIso) return false;
    if (q && !`${t.title} ${t.tag}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const finish = (id: string, from: Status) => {
    const t = tasksRef.current.find((x) => x.id === id);
    if (!t) return;
    if (t.status !== from) {
      setTasks((ts) =>
        ts.map((x) =>
          x.id === id ? { ...x, prog: t.status === "done" ? 1 : x.prog } : x
        )
      );
      if (t.persistedPersonal) {
        fetch("/api/student/tasks", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: t.id, status: t.status }),
        }).catch(() => {});
      }
      if (t.status === "done") onToast(`“${t.title}” marked completed`);
    }
  };

  const deletePersonalTask = async (id: string, title: string) => {
    setTasks((prev) => prev.filter((x) => x.id !== id));
    await fetch("/api/student/tasks", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
    onToast(`Removed “${title}”`);
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      const wrap = wrapRef.current;
      if (!d || !wrap || e.pointerId !== d.pointerId) return;
      if (!d.active) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
        d.active = true;
        setMenu(null);
        setDrag({ id: d.id, w: d.w, dropping: false });
      }
      const wr = wrap.getBoundingClientRect();
      gx.set(e.clientX - wr.left - d.offX);
      gy.set(e.clientY - wr.top - d.offY);
      const under = document.elementFromPoint(
        e.clientX,
        e.clientY
      ) as HTMLElement | null;
      const col = under?.closest<HTMLElement>("[data-fy-col]");
      if (!col) {
        setOver(null);
        return;
      }
      const status = col.dataset.fyCol as Status;
      setOver(status);
      let before: string | null = null;
      for (const c of col.querySelectorAll<HTMLElement>("[data-fy-task]")) {
        if (c.dataset.fyTask === d.id) continue;
        const r = c.getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) {
          before = c.dataset.fyTask ?? null;
          break;
        }
      }
      const key = `${status}|${before ?? ""}`;
      if (key !== d.key) {
        d.key = key;
        setTasks((ts) => moveTask(ts, d.id, status, before));
      }
    };
    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      dragRef.current = null;
      if (!d.active) return;
      setOver(null);
      const wrap = wrapRef.current;
      const ph = wrap?.querySelector<HTMLElement>(`[data-fy-task="${d.id}"]`);
      const done = () => {
        setDrag(null);
        finish(d.id, d.from);
      };
      if (!wrap || !ph || reduce || e.type === "pointercancel") {
        done();
        return;
      }
      setDrag((s) => (s ? { ...s, dropping: true } : s));
      const wr = wrap.getBoundingClientRect();
      const r = ph.getBoundingClientRect();
      Promise.all([
        animate(gx, r.left - wr.left, { duration: 0.3, ease: E_OUT }),
        animate(gy, r.top - wr.top, { duration: 0.3, ease: E_OUT }),
      ]).then(done);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gx, gy, reduce, setTasks]);

  const startDrag = (e: ReactPointerEvent<HTMLElement>, t: PortalTaskItem) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button,[role=menu]")) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const r = e.currentTarget.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    gx.set(r.left - wr.left);
    gy.set(r.top - wr.top);
    dragRef.current = {
      id: t.id,
      pointerId: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      offX: e.clientX - r.left,
      offY: e.clientY - r.top,
      w: r.width,
      active: false,
      from: t.status,
      key: "",
    };
  };

  const ghost = drag ? tasks.find((t) => t.id === drag.id) : undefined;

  return (
    <>
      <ViewHead
        title="Assignments & Study Board"
        sub="Drag cards between stages or add personal study tasks to stay on track."
        id="fy-h-tasks"
      >
        <Magnetic className="fy-primary" onClick={onNewTask}>
          <Plus className="h-4 w-4" />
          New Study Task
        </Magnetic>
      </ViewHead>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-[var(--card)] p-1 border border-[var(--border)]">
          {(
            [
              { id: "all", label: "All" },
              { id: "high", label: "High priority" },
              { id: "week", label: "With due date" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                filter === f.id
                  ? "fy-primary"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--muted-foreground)]">
          <strong className="text-[var(--foreground)]">{shown.length}</strong>{" "}
          items
        </p>
      </div>

      <div ref={wrapRef} className="relative">
        <motion.div layoutScroll className="fy-kanban fy-scroll">
          {STATUSES.map((s) => {
            const list = shown.filter((t) => t.status === s.id);
            const isOver = over === s.id;
            return (
              <section
                key={s.id}
                data-fy-col={s.id}
                className={`flex min-h-[380px] min-w-0 flex-col rounded-[20px] p-3.5 transition ${
                  isOver
                    ? "bg-[var(--fy-soft)] shadow-[inset_0_0_0_2px_var(--fy-600)]"
                    : "bg-[var(--card)]/70 border border-[var(--border)]"
                }`}
              >
                <div className="flex items-center gap-2 px-1 pb-3 pt-0.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: s.dot }}
                  />
                  <h2 className="text-sm font-semibold">{s.label}</h2>
                  <span className="ml-auto rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-semibold">
                    {list.length}
                  </span>
                </div>

                <div className="grid min-h-[60px] flex-1 content-start gap-2.5">
                  {list.map((t) => {
                    const isPlaceholder = drag?.id === t.id;
                    return (
                      <motion.article
                        key={t.id}
                        layout
                        data-fy-task={t.id}
                        onPointerDown={(e) => startDrag(e, t)}
                        className={`relative select-none rounded-2xl border border-[var(--border)] p-3.5 ${
                          isPlaceholder
                            ? "bg-[var(--fy-soft)]/50 opacity-50"
                            : "cursor-grab bg-[var(--card)] shadow-[var(--fy-shadow)] active:cursor-grabbing"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[var(--fy-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--fy-text)]">
                            {t.tag}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--muted-foreground)]">
                            <Flag className="h-3 w-3" />
                            {PRI_LABEL[t.pri]}
                          </span>
                          <button
                            type="button"
                            aria-label={`Move ${t.title}`}
                            onClick={() =>
                              setMenu((m) => (m === t.id ? null : t.id))
                            }
                            className="ml-auto grid h-7 w-7 place-items-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--muted)] cursor-pointer"
                          >
                            <Ellipsis className="h-4 w-4" />
                          </button>
                        </div>

                        <p
                          className={`mt-2 text-sm font-semibold ${
                            t.status === "done"
                              ? "line-through text-[var(--muted-foreground)]"
                              : ""
                          }`}
                        >
                          {t.title}
                        </p>

                        {t.dueIso && (
                          <p className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                            <Clock className="h-3.5 w-3.5" />
                            {fmtShort.format(new Date(t.dueIso))}
                          </p>
                        )}

                        <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2 text-[11px]">
                          {t.persistedPersonal ? (
                            <button
                              type="button"
                              onClick={() => deletePersonalTask(t.id, t.title)}
                              className="inline-flex items-center gap-1 text-[var(--fy-rose)] hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          ) : (
                            <Link
                              href="/app/assignments"
                              className="font-semibold text-[var(--fy-text)] hover:underline"
                            >
                              Open Assignment →
                            </Link>
                          )}
                        </div>

                        {menu === t.id && (
                          <div
                            role="menu"
                            className="absolute right-2 top-11 z-30 min-w-[160px] rounded-xl bg-[var(--card)] p-1.5 shadow-[var(--fy-pop)]"
                          >
                            {STATUSES.map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => {
                                  const from = t.status;
                                  setTasks((ts) =>
                                    moveTask(ts, t.id, st.id, null)
                                  );
                                  tasksRef.current = moveTask(
                                    tasksRef.current,
                                    t.id,
                                    st.id,
                                    null
                                  );
                                  finish(t.id, from);
                                  setMenu(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium hover:bg-[var(--fy-soft)] cursor-pointer"
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ background: st.dot }}
                                />
                                {st.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </motion.article>
                    );
                  })}

                  {list.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[var(--border)] px-3 py-5 text-center text-xs text-[var(--fy-faint)]">
                      Drop a card here
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </motion.div>

        {drag && ghost && (
          <motion.div
            aria-hidden="true"
            style={{ x: gx, y: gy, width: drag.w }}
            className="pointer-events-none absolute left-0 top-0 z-40 rounded-2xl border border-[var(--fy-600)] bg-[var(--card)] p-3.5 shadow-xl"
          >
            <p className="text-sm font-semibold">{ghost.title}</p>
          </motion.div>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- calendar view */

function CalendarView({
  sessions,
  today,
  weekStart,
}: {
  sessions: PortalSessionItem[];
  today: Date;
  weekStart: 0 | 1;
}) {
  const todayIso = isoDate(today);
  const [month, setMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1, 12)
  );
  const [sel, setSel] = useState(todayIso);

  const byDay = useMemo(() => {
    const map: Record<string, PortalSessionItem[]> = {};
    for (const s of sessions) {
      const k = isoDate(new Date(s.starts_at));
      (map[k] ??= []).push(s);
    }
    return map;
  }, [sessions]);

  const lead = (month.getDay() - weekStart + 7) % 7;
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const total = Math.ceil((lead + dim) / 7) * 7;
  const cells = Array.from(
    { length: total },
    (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i, 12)
  );
  const dow = Array.from({ length: 7 }, (_, i) =>
    fmtDowShort.format(new Date(2026, 0, 4 + weekStart + i))
  );

  const selDate = parseIso(sel);
  const agenda = byDay[sel] ?? [];

  return (
    <>
      <ViewHead
        title="Class Schedule"
        sub="Live online & onsite sessions displayed in Asia/Karachi (PKT)."
        id="fy-h-calendar"
      >
        <Magnetic
          className="fy-ghost"
          onClick={() => {
            setMonth(new Date(today.getFullYear(), today.getMonth(), 1, 12));
            setSel(todayIso);
          }}
        >
          <CalendarDays className="h-4 w-4" />
          Today
        </Magnetic>
      </ViewHead>

      <div className="fy-cal">
        <Card area="month" className="flex flex-col" label="Month Calendar">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{fmtMonth.format(month)}</h2>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setMonth(
                    new Date(month.getFullYear(), month.getMonth() - 1, 1, 12)
                  )
                }
                className="grid h-9 w-9 place-items-center rounded-full bg-[var(--muted)] hover:bg-[var(--fy-soft)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setMonth(
                    new Date(month.getFullYear(), month.getMonth() + 1, 1, 12)
                  )
                }
                className="grid h-9 w-9 place-items-center rounded-full bg-[var(--muted)] hover:bg-[var(--fy-soft)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-2 mt-4 grid grid-cols-7 gap-1.5">
            {dow.map((d) => (
              <span
                key={d}
                className="text-center text-xs font-semibold uppercase text-[var(--fy-faint)]"
              >
                {d}
              </span>
            ))}
          </div>

          <div className="grid auto-rows-[52px] grid-cols-7 gap-1.5 md:auto-rows-[76px]">
            {cells.map((d) => {
              const k = isoDate(d);
              const evts = byDay[k] ?? [];
              const out = d.getMonth() !== month.getMonth();
              const isToday = k === todayIso;
              const on = k === sel;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSel(k)}
                  className={`flex flex-col items-start rounded-xl p-1.5 text-left transition cursor-pointer ${
                    on
                      ? "bg-[var(--card)] shadow-[inset_0_0_0_2px_var(--fy-700)]"
                      : out
                        ? "opacity-45 hover:bg-[var(--fy-soft)]"
                        : "bg-[var(--muted)] hover:bg-[var(--fy-soft)]"
                  }`}
                >
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${
                      isToday ? "bg-[var(--fy-700)] text-white" : ""
                    }`}
                  >
                    {d.getDate()}
                  </span>
                  {evts.slice(0, 1).map((e) => (
                    <span
                      key={e.id}
                      className="mt-1 hidden w-full truncate rounded bg-[var(--fy-soft)] px-1 text-[10px] font-semibold text-[var(--fy-text)] md:block"
                    >
                      {e.title}
                    </span>
                  ))}
                </button>
              );
            })}
          </div>
        </Card>

        <Card area="agenda" label="Selected Day Agenda">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--fy-text)]">
            {fmtDow.format(selDate)}
            {sel === todayIso ? " · Today" : ""}
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold">
            {fmtDayLong.format(selDate)}
          </h2>
          {agenda.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {agenda.map((s) => (
                <li
                  key={s.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-3"
                >
                  <p className="text-sm font-semibold">{s.title}</p>
                  <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    {fmtTimePKT.format(new Date(s.starts_at))} · {s.mode}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-xs text-[var(--fy-faint)]">
              No classes scheduled on this day.
            </p>
          )}
        </Card>

        <Card area="next" label="Upcoming Sessions">
          <h2 className="text-[17px] font-semibold">Upcoming Sessions</h2>
          {sessions.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--fy-faint)]">
              No upcoming sessions published yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {sessions.slice(0, 5).map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[var(--muted)] p-2.5 text-xs"
                >
                  <span className="truncate font-semibold">{s.title}</span>
                  <span className="shrink-0 text-[var(--muted-foreground)]">
                    {fmtShort.format(new Date(s.starts_at))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

/* -------------------------------------------------------------- courses view */

function CoursesView({
  courses,
  q,
}: {
  courses: PortalCourseItem[];
  q: string;
}) {
  const list = courses.filter(
    (c) => !q || c.title.toLowerCase().includes(q)
  );
  return (
    <>
      <ViewHead
        title="Tech Titans Programs"
        sub="Official programs offered by Tech Titans Pakistan."
        id="fy-h-courses"
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => (
          <Card key={c.id} lift className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--fy-soft)] text-[var(--fy-text)]">
                  <BookOpen className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="rounded-full bg-[var(--fy-green-bg)] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[var(--fy-green)]">
                  {c.status}
                </span>
              </div>
              <h2 className="mt-3.5 text-base font-semibold">{c.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                {c.description ??
                  "Course overview and syllabus pending owner upload (see TODO_OWNER.md)."}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--fy-faint)]">
              <span>
                {c.duration_weeks ? `${c.duration_weeks} weeks` : "Duration TBD"}
              </span>
              <span className="font-mono text-[11px]">{c.slug}</span>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- settings view */

function SettingsView({
  profile,
  theme,
  onTheme,
  accent,
  onAccent,
  weekStart,
  onWeekStart,
}: {
  profile: UserProfile;
  theme: Theme;
  onTheme: (t: Theme) => void;
  accent: string;
  onAccent: (hex: string) => void;
  weekStart: 0 | 1;
  onWeekStart: (w: 0 | 1) => void;
}) {
  const [tab, setTab] = useState<"profile" | "look">("look");

  return (
    <>
      <ViewHead
        title="Settings"
        sub="Customize your Tech Titans Portal appearance and inspect your account."
        id="fy-h-settings"
      />
      <div className="fy-set">
        <Card className="!p-2">
          <div className="grid grid-cols-2 gap-1 md:flex md:flex-col">
            <button
              type="button"
              onClick={() => setTab("look")}
              className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium cursor-pointer ${
                tab === "look"
                  ? "fy-primary"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <Palette className="h-4 w-4" />
              Appearance
            </button>
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium cursor-pointer ${
                tab === "profile"
                  ? "fy-primary"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <UserRound className="h-4 w-4" />
              Identity
            </button>
          </div>
        </Card>

        <Card>
          {tab === "look" ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold">Appearance</h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  Switch between light/dark mode and Tech Titans brand accents.
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--muted-foreground)]">
                  Theme
                </p>
                <div className="mt-2.5 flex gap-2.5">
                  {(
                    [
                      { id: "light", label: "Light", icon: Sun },
                      { id: "dark", label: "Dark", icon: Moon },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const on = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onTheme(opt.id)}
                        className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium cursor-pointer ${
                          on
                            ? "fy-primary"
                            : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--muted-foreground)]">
                  Brand Accent
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {ACCENTS.map((a) => {
                    const on = accent.toLowerCase() === a.hex.toLowerCase();
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => onAccent(a.hex)}
                        className={`inline-flex h-10 items-center gap-2 rounded-full pl-2 pr-4 text-sm font-medium cursor-pointer ${
                          on
                            ? "bg-[var(--fy-soft)] shadow-[inset_0_0_0_2px_var(--fy-700)]"
                            : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                        }`}
                      >
                        <span
                          className="grid h-6 w-6 place-items-center rounded-full text-white"
                          style={{ background: a.hex }}
                        >
                          {on && <Check className="h-3.5 w-3.5" />}
                        </span>
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--muted-foreground)]">
                  Calendar Week Starts On
                </p>
                <div className="mt-2.5 flex gap-2.5">
                  {[
                    { id: 1 as const, label: "Monday" },
                    { id: 0 as const, label: "Sunday" },
                  ].map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onWeekStart(w.id)}
                      className={`h-10 rounded-full px-4 text-sm font-medium cursor-pointer ${
                        weekStart === w.id
                          ? "fy-primary"
                          : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Student Identity</h2>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[var(--muted-foreground)]">
                    Full Name
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {profile.full_name || "Unnamed"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted-foreground)]">
                    Student ID
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-[var(--fy-text)]">
                    {profile.student_code ?? "Pending"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted-foreground)]">
                    Email
                  </dt>
                  <dd className="mt-1 font-mono text-xs">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted-foreground)]">
                    Role
                  </dt>
                  <dd className="mt-1 text-sm font-medium capitalize">
                    {profile.role.replace("_", " ")}
                  </dd>
                </div>
              </dl>
              <Link
                href="/app/settings"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--fy-soft)] px-4 py-2 text-xs font-semibold text-[var(--fy-text)] hover:brightness-95"
              >
                Open Full Settings Center (Notifications, Privacy, Guide &amp; Backup)
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

/* --------------------------------------------------------------- component */

export default function FernlyDashboard({
  profile,
  courses,
  enrollments,
  sessions,
  initialTasks,
  announcements,
  attendance,
  certificatesCount,
  accent: accentProp = "#0090d0",
  theme: themeProp = "light",
  className = "",
}: FernlyDashboardProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>(themeProp);
  const [accent, setAccent] = useState(accentProp);
  const [weekStart, setWeekStart] = useState<0 | 1>(1);
  const [today] = useState(noon);
  const [view, setView] = useState<View>("dashboard");
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState<PortalTaskItem[]>(initialTasks);
  const [tracker, setTracker] = useState<{ acc: number; since: number | null }>({
    acc: 0,
    since: null,
  });
  const [now, setNow] = useState(() => Date.now());
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskTag, setNewTaskTag] = useState(
    courses[0]?.title ?? "General Study"
  );
  const [newTaskPri, setNewTaskPri] = useState<Pri>("med");
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const boardRef = useRef<HTMLElement | null>(null);

  // Sync Fernly theme & accent with global portal preferences
  useEffect(() => {
    const cached = readCachedPreferences();
    setTheme(resolveEffectiveDark(cached.theme) ? "dark" : "light");
    if (cached.accent) setAccent(cached.accent);

    const onPref = (e: Event) => {
      const ce = e as CustomEvent<PortalPreferences>;
      if (!ce.detail) return;
      setTheme(resolveEffectiveDark(ce.detail.theme) ? "dark" : "light");
      if (ce.detail.accent) setAccent(ce.detail.accent);
    };
    window.addEventListener("ttsp:preferences", onPref);
    return () => window.removeEventListener("ttsp:preferences", onPref);
  }, []);

  function syncThemeChange(nextTheme: Theme) {
    setTheme(nextTheme);
    applyPreferencesToDocument({ theme: nextTheme }, true, true);
  }

  function syncAccentChange(hex: string) {
    setAccent(hex);
    applyPreferencesToDocument({ accent: hex }, true, true);
  }

  const q = query.trim().toLowerCase();
  const dark = theme === "dark";
  const openCount = tasks.filter((t) => t.status !== "done").length;

  useEffect(() => {
    if (tracker.since === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [tracker.since]);

  const elapsed = Math.floor(
    tracker.acc +
      (tracker.since !== null ? Math.max(0, now - tracker.since) / 1000 : 0)
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const say = (msg: string) => setToast({ id: Date.now(), msg });

  const go = (v: View) => {
    setView(v);
    boardRef.current?.scrollTo({ top: 0 });
  };

  const onTracker = (a: "toggle" | "stop") => {
    const t = Date.now();
    setNow(t);
    if (a === "toggle") {
      setTracker((s) =>
        s.since !== null
          ? { acc: s.acc + (t - s.since) / 1000, since: null }
          : { acc: s.acc, since: t }
      );
      return;
    }
    say(elapsed ? `Study session logged: ${hms(elapsed)}` : "Timer reset");
    setTracker({ acc: 0, since: null });
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const dueIso = dayOffset(today, 7).toISOString();
    setNewTaskTitle("");
    setTaskDialogOpen(false);

    try {
      const res = await fetch("/api/student/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          tag: newTaskTag,
          priority: newTaskPri,
          due_at: dueIso,
        }),
      });
      const json = (await res.json()) as {
        task?: {
          id: string;
          title: string;
          tag: string;
          priority: Pri;
          status: Status;
          due_at: string | null;
        };
      };
      if (res.ok && json.task) {
        setTasks((prev) => [
          {
            id: json.task!.id,
            title: json.task!.title,
            tag: json.task!.tag,
            pri: json.task!.priority,
            status: json.task!.status,
            dueIso: json.task!.due_at,
            prog: 0,
            persistedPersonal: true,
          },
          ...prev,
        ]);
        say(`“${title}” saved to your study board`);
        return;
      }
    } catch {
      // Fallback below if offline
    }
    say("Could not save study task");
  };

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  const rootStyle = { "--fy-a": accent } as CSSProperties;
  const isStaff =
    profile.role === "super_admin" || profile.role === "admin";
  const isTeacher = isStaff || profile.role === "teacher";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`fy-root ${dark ? "fy-dark" : ""} w-full ${className}`}
        style={rootStyle}
      >
        <style>{STYLE}</style>
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[100rem] flex-col md:flex-row gap-[14px] p-2.5 sm:p-[14px] lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
          {/* UNIFIED ANIMATED COLLAPSIBLE HOVER SIDEBAR */}
          <Sidebar open={sidebarOpen} setOpen={setSidebarOpen}>
            <SidebarBody className="justify-between gap-4 rounded-[24px] border border-[var(--border)] bg-[var(--muted)] md:h-full">
              <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
                <div className="flex items-center justify-center md:justify-start px-0.5 py-1 min-h-[44px]">
                  {sidebarOpen ? (
                    <TechTitansLogo variant={dark ? "light" : "dark"} size="sm" />
                  ) : (
                    <Image
                      src="/brand/tech-titans-icon.png"
                      alt="Tech Titans"
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded-xl object-cover shadow-xs"
                    />
                  )}
                </div>

                <div className="mt-5 space-y-4">
                  {NAV_GROUPS.map((g) => (
                    <nav key={g.id}>
                      {sidebarOpen && (
                        <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                          {g.label}
                        </p>
                      )}
                      <ul className="space-y-1">
                        {g.items.map((n) => {
                          const on = n.id === view;
                          const Icon = n.icon;
                          return (
                            <li key={n.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  go(n.id);
                                  setSidebarOpen(false);
                                }}
                                title={n.label}
                                className={`fy-focus-in flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                                  on
                                    ? "fy-primary font-semibold shadow-xs"
                                    : "text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                                }`}
                              >
                                <Icon className="h-5 w-5 flex-shrink-0" strokeWidth={1.75} />
                                {sidebarOpen && (
                                  <span className="truncate whitespace-pre">
                                    {n.label}
                                  </span>
                                )}
                                {sidebarOpen && n.id === "tasks" && openCount > 0 && (
                                  <span className="ml-auto rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold">
                                    {openCount}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </nav>
                  ))}

                  {/* Complete Student Pages Menu */}
                  <div className="border-t border-[var(--border)] pt-3 space-y-1">
                    {sidebarOpen && (
                      <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                        Student Menu
                      </p>
                    )}
                    {[
                      { label: "Attendance", href: "/app/attendance", icon: ClipboardCheck },
                      { label: "Grades & Exams", href: "/app/grades", icon: GraduationCap },
                      { label: "Materials (PPT/PDF)", href: "/app/materials", icon: ScrollText },
                      { label: "Certificates", href: "/app/certificates", icon: Award },
                      { label: "Notifications", href: "/app/notifications", icon: Bell },
                      { label: "Account & Profile", href: "/app/profile", icon: UserRound },
                      { label: "Settings Center", href: "/app/settings", icon: Settings },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          title={item.label}
                          className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                        >
                          <Icon className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
                          {sidebarOpen && <span className="whitespace-pre">{item.label}</span>}
                        </Link>
                      );
                    })}
                  </div>

                  {(isTeacher || isStaff) && (
                    <div className="border-t border-[var(--border)] pt-3 space-y-1">
                      {sidebarOpen && (
                        <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                          Staff Portals
                        </p>
                      )}
                      {isStaff && (
                        <Link
                          href="/admin"
                          title="Admin Command Center"
                          className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-semibold text-[var(--fy-text)] bg-[var(--fy-soft)] hover:brightness-95"
                        >
                          <ShieldCheck className="h-5 w-5 flex-shrink-0" />
                          {sidebarOpen && <span className="whitespace-pre">Admin Portal</span>}
                        </Link>
                      )}
                      {isTeacher && (
                        <Link
                          href="/teach"
                          title="Teacher Portal"
                          className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                        >
                          <GraduationCap className="h-5 w-5 flex-shrink-0" />
                          {sidebarOpen && <span className="whitespace-pre">Teacher Portal</span>}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-3">
                {sidebarOpen ? (
                  <div className="fy-swirl rounded-2xl p-3.5">
                    <p className="text-[11px] font-medium text-white/75">
                      Permanent Student ID
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                      {profile.student_code ?? "ID Pending"}
                    </p>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/15 py-2 text-xs font-semibold text-white transition hover:bg-white/25 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Sign out"
                    aria-label="Sign out"
                    className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                )}
              </div>
            </SidebarBody>
          </Sidebar>

          {/* MAIN RIGHT COLUMN */}
          <div className="flex min-w-0 flex-1 flex-col gap-3 lg:min-h-0">
            {/* TOP HEADER */}
            <header className="relative z-30 flex items-center gap-2.5 rounded-[22px] border border-[var(--border)] bg-[var(--muted)] px-3 py-2.5 sm:px-4">
              <div className="lg:hidden">
                <TechTitansLogo variant={dark ? "light" : "dark"} size="sm" />
              </div>

              <form
                role="search"
                className="relative min-w-0 flex-1 sm:max-w-[360px]"
                onSubmit={(e) => e.preventDefault()}
              >
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search courses or assignments..."
                  className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--card)] pl-10 pr-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--fy-faint)] focus:border-[var(--fy-700)]"
                />
              </form>

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => syncThemeChange(dark ? "light" : "dark")}
                  aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                  className="fy-focus grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] cursor-pointer"
                >
                  {dark ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>

                <NotificationBell />
                <AccountSettingsMenu profile={profile} />
              </div>
            </header>

            {/* MAIN SCROLLABLE STAGE */}
            <main
              ref={(el) => {
                boardRef.current = el;
              }}
              className="fy-scroll min-w-0 flex-1 rounded-[24px] border border-[var(--border)] bg-[var(--muted)] px-3 pb-24 pt-5 sm:px-5 lg:min-h-0 lg:overflow-y-auto lg:pb-6"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={view}
                  variants={viewV}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                  className="lg:flex lg:min-h-full lg:flex-col"
                >
                  {view === "dashboard" ? (
                    <DashboardView
                      profile={profile}
                      q={q}
                      courses={courses}
                      enrollments={enrollments}
                      sessions={sessions}
                      tasks={tasks}
                      announcements={announcements}
                      attendance={attendance}
                      certificatesCount={certificatesCount}
                      elapsed={elapsed}
                      running={tracker.since !== null}
                      onTracker={onTracker}
                      onNewTask={() => setTaskDialogOpen(true)}
                      onGo={go}
                    />
                  ) : view === "tasks" ? (
                    <TasksView
                      q={q}
                      tasks={tasks}
                      setTasks={setTasks}
                      onNewTask={() => setTaskDialogOpen(true)}
                      onToast={say}
                    />
                  ) : view === "calendar" ? (
                    <CalendarView
                      sessions={sessions}
                      today={today}
                      weekStart={weekStart}
                    />
                  ) : view === "courses" ? (
                    <CoursesView courses={courses} q={q} />
                  ) : (
                    <SettingsView
                      profile={profile}
                      theme={theme}
                      onTheme={syncThemeChange}
                      accent={accent}
                      onAccent={(hex) => {
                        syncAccentChange(hex);
                        say("Theme accent saved across portal");
                      }}
                      weekStart={weekStart}
                      onWeekStart={(w) => {
                        setWeekStart(w);
                        say(
                          `Calendar now starts on ${w === 1 ? "Monday" : "Sunday"}`
                        );
                      }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        {/* MOBILE BOTTOM TAB BAR */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 lg:hidden"
        >
          <ul className="grid w-full max-w-[380px] grid-cols-5 gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-xl">
            {NAV.map((n) => {
              const Icon = n.icon;
              const on = n.id === view;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => go(n.id)}
                    className={`flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold cursor-pointer ${
                      on
                        ? "fy-primary"
                        : "text-[var(--muted-foreground)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{n.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* ADD STUDY TASK MODAL */}
        <AnimatePresence>
          {taskDialogOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-xs"
            >
              <form
                onSubmit={handleAddTask}
                className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Add Study Task</h2>
                  <button
                    type="button"
                    onClick={() => setTaskDialogOpen(false)}
                    className="grid h-8 w-8 place-items-center rounded-full hover:bg-[var(--muted)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                    Task title
                  </label>
                  <input
                    type="text"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="e.g. Complete Cybersecurity Lab 1"
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-sm outline-none focus:border-[var(--fy-700)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                      Course / Tag
                    </label>
                    <select
                      value={newTaskTag}
                      onChange={(e) => setNewTaskTag(e.target.value)}
                      className="mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-sm"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.title}>
                          {c.title}
                        </option>
                      ))}
                      <option value="General Study">General Study</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                      Priority
                    </label>
                    <select
                      value={newTaskPri}
                      onChange={(e) => setNewTaskPri(e.target.value as Pri)}
                      className="mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-sm"
                    >
                      <option value="high">High</option>
                      <option value="med">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTaskDialogOpen(false)}
                    className="fy-ghost h-10 rounded-full px-4 text-sm font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="fy-primary h-10 rounded-full px-5 text-sm font-medium cursor-pointer"
                  >
                    Add Task
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOAST */}
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6"
        >
          <AnimatePresence>
            {toast && (
              <motion.p
                key={toast.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="rounded-full bg-[var(--fy-950)] px-5 py-2.5 text-xs font-semibold text-white shadow-xl"
              >
                {toast.msg}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <TechTitansAssistant />
      </div>
    </MotionConfig>
  );
}
