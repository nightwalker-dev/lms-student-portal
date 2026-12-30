"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Clock,
  Compass,
  FileText,
  GraduationCap,
  Home,
  Layers,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
  User,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { UserProfile } from "@/lib/rbac/roles";
import { resolveProfileAvatar } from "@/lib/avatars";
import {
  PORTAL_BG_PATTERNS,
  applyPreferencesToDocument,
  readCachedPreferences,
  resolveEffectiveDark,
  type PortalPreferences,
} from "@/lib/preferences";
import { TechTitansLogo } from "@/components/brand/TechTitansLogo";
import { SignOutButton } from "@/components/shared/SignOutButton";
import { NotificationBell } from "@/components/shared/NotificationBell";
import { AccountSettingsMenu } from "@/components/layout/AccountSettingsMenu";
import { TechTitansAssistant } from "@/components/chat/TechTitansAssistant";
import { ScrollReveal } from "@/components/shared/ScrollEnhancements";
import { FirstVisitGuideModal } from "@/components/shared/FirstVisitGuideModal";
import { UiversePatternLayer } from "@/components/ui/uiverse-patterns";
import { SolarSystemOrbit } from "@/components/ui/solar-system-orbit";
import { WaterRippleImage } from "@/components/ui/water-ripple-image";
import {
  Sidebar,
  SidebarBody,
  SidebarLink,
  type SidebarNavLink,
} from "@/components/ui/sidebar";

interface NavDef {
  label: string;
  shortLabel?: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: string;
}

interface NavSection {
  id: string;
  heading: string;
  items: NavDef[];
}

const SIDEBAR_PIN_KEY = "ttsp_sidebar_expanded_v2";

export const LEARNING_WORKSPACE_NAV: NavDef[] = [
  { label: "Command Deck", shortLabel: "Home", href: "/app", icon: Home },
  { label: "Courses & Tracks", shortLabel: "Courses", href: "/app/courses", icon: BookOpen },
  { label: "Learning Plan", shortLabel: "Plan", href: "/app/plan", icon: ListChecks },
  { label: "Live Polls", shortLabel: "Polls", href: "/app/polls", icon: BarChart3 },
  { label: "Schedule & Quizzes", shortLabel: "Schedule", href: "/app/schedule", icon: Calendar },
  { label: "Materials Library", shortLabel: "Materials", href: "/app/materials", icon: ScrollText },
  { label: "Assignments", shortLabel: "Tasks", href: "/app/assignments", icon: FileText },
  { label: "Attendance", shortLabel: "Attend", href: "/app/attendance", icon: ClipboardCheck },
  { label: "Grades & Results", shortLabel: "Grades", href: "/app/grades", icon: GraduationCap },
  { label: "Certificates", shortLabel: "Certs", href: "/app/certificates", icon: Award },
];

const INSTRUCTOR_STUDIO_NAV: NavDef[] = [
  {
    label: "Instructor Studio",
    shortLabel: "Teach",
    href: "/teach",
    icon: LayoutDashboard,
    badge: "Teach",
  },
];

const ADMIN_COMMAND_NAV: NavDef[] = [
  { label: "Admin Overview", shortLabel: "Admin", href: "/admin", icon: ShieldCheck, badge: "Ops" },
  { label: "Users & Roles", shortLabel: "Users", href: "/admin/users", icon: Users },
  { label: "Approvals Queue", href: "/admin/approvals", icon: ClipboardCheck },
  { label: "Course Builder", shortLabel: "Builder", href: "/admin/courses", icon: BookOpen },
  { label: "Calendar Manager", href: "/admin/calendar", icon: Calendar },
  { label: "Cohorts & Batches", href: "/admin/cohorts", icon: Layers },
  { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
  { label: "Issue Certificates", href: "/admin/certificates", icon: Award },
];

const ACCOUNT_SYSTEM_NAV: NavDef[] = [
  { label: "Notifications", href: "/app/notifications", icon: Bell },
  { label: "Profile & 3D Avatar", href: "/app/profile", icon: User },
  { label: "Settings Studio", shortLabel: "Settings", href: "/app/settings", icon: Settings },
];

// Keep STUDENT_NAV export for backwards compatibility
export const STUDENT_NAV = [...LEARNING_WORKSPACE_NAV, ...ACCOUNT_SYSTEM_NAV];

interface PortalShellProps {
  profile: UserProfile;
  area: "student" | "teacher" | "admin";
  activePath: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function PortalShell({
  profile,
  area,
  activePath,
  title,
  subtitle,
  children,
}: PortalShellProps) {
  const [open, setOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      const saved = window.localStorage.getItem(SIDEBAR_PIN_KEY);
      return saved === null ? true : saved === "1";
    } catch {
      return true;
    }
  });
  const [tourOpen, setTourOpen] = useState(false);
  const [prefs, setPrefs] = useState<PortalPreferences>(
    () => readCachedPreferences()
  );
  const [isDark, setIsDark] = useState(false);
  const [pktTime, setPktTime] = useState<string>("");
  const boardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const syncState = (p: PortalPreferences) => {
      setPrefs(p);
      setIsDark(resolveEffectiveDark(p.theme));
    };
    syncState(readCachedPreferences());

    const onPref = (e: Event) => {
      const ce = e as CustomEvent<PortalPreferences>;
      if (ce.detail) syncState(ce.detail);
    };
    window.addEventListener("ttsp:preferences", onPref);

    const updateClock = () => {
      try {
        setPktTime(
          new Intl.DateTimeFormat("en-PK", {
            timeZone: "Asia/Karachi",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }).format(new Date())
        );
      } catch {
        setPktTime("");
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);

    return () => {
      window.removeEventListener("ttsp:preferences", onPref);
      window.clearInterval(timer);
    };
  }, []);

  function toggleSidebarPinned() {
    setOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_PIN_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!boardRef.current || prefs.reducedMotion || !prefs.ambientMotion) {
      return;
    }
    const rect = boardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    boardRef.current.style.setProperty("--spot-x", `${x}px`);
    boardRef.current.style.setProperty("--spot-y", `${y}px`);
  }

  function toggleTheme() {
    const nextTheme = isDark ? "light" : "dark";
    applyPreferencesToDocument({ theme: nextTheme }, true, true);
  }

  function toggleSound() {
    applyPreferencesToDocument(
      { soundEffects: !prefs.soundEffects },
      true,
      true
    );
  }

  function cycleBackgroundPattern() {
    const idx = PORTAL_BG_PATTERNS.findIndex((p) => p.id === prefs.bgPattern);
    const nextItem =
      PORTAL_BG_PATTERNS[(idx + 1) % PORTAL_BG_PATTERNS.length] ??
      PORTAL_BG_PATTERNS[0];
    if (nextItem) {
      applyPreferencesToDocument({ bgPattern: nextItem.id }, true, true);
    }
  }

  const isStaff = profile.role === "super_admin" || profile.role === "admin";
  const isTeacher = isStaff || profile.role === "teacher";

  // ONE Unified Role-Based Sidebar across EVERY route — never changes or swaps when clicking between icons!
  const navSections: NavSection[] = [
    {
      id: "workspace",
      heading: "Workspace & Learning",
      items: LEARNING_WORKSPACE_NAV,
    },
    ...(isTeacher
      ? [
          {
            id: "teaching",
            heading: "Teaching",
            items: INSTRUCTOR_STUDIO_NAV,
          },
        ]
      : []),
    ...(isStaff
      ? [
          {
            id: "admin",
            heading: "Administration",
            items: ADMIN_COMMAND_NAV,
          },
        ]
      : []),
    {
      id: "account",
      heading: "Account & Studio",
      items: ACCOUNT_SYSTEM_NAV,
    },
  ];

  // Unified mobile bottom dock derived strictly from role (consistent across all tabs!)
  const mobileDock: NavDef[] = isStaff
    ? [
        { label: "Deck", href: "/app", icon: Home },
        { label: "Courses", href: "/app/courses", icon: BookOpen },
        { label: "Teach", href: "/teach", icon: LayoutDashboard },
        { label: "Admin", href: "/admin", icon: ShieldCheck },
        { label: "Settings", href: "/app/settings", icon: Settings },
      ]
    : isTeacher
      ? [
          { label: "Deck", href: "/app", icon: Home },
          { label: "Teach", href: "/teach", icon: LayoutDashboard },
          { label: "Materials", href: "/app/materials", icon: ScrollText },
          { label: "Polls", href: "/app/polls", icon: BarChart3 },
          { label: "Settings", href: "/app/settings", icon: Settings },
        ]
      : [
          { label: "Deck", href: "/app", icon: Home },
          { label: "Courses", href: "/app/courses", icon: BookOpen },
          { label: "Plan", href: "/app/plan", icon: ListChecks },
          { label: "Polls", href: "/app/polls", icon: BarChart3 },
          { label: "Settings", href: "/app/settings", icon: Settings },
        ];

  const areaPlate =
    area === "admin"
      ? "Admin Command Center"
      : area === "teacher"
        ? "Instructor Studio"
        : "Unified Student Workspace";

  const activePatternLabel =
    PORTAL_BG_PATTERNS.find((p) => p.id === prefs.bgPattern)?.label ??
    "Clean Glass";

  const patternOpacity = Math.min(
    Math.max(prefs.bgPatternOpacity ?? 0.24, 0.08),
    0.65
  );

  const avatarSrc = resolveProfileAvatar(profile.avatar_path);
  const initials =
    (profile.full_name || profile.email)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "TT";

  function toSidebarLink(item: NavDef): SidebarNavLink {
    const Icon = item.icon;
    const isActive = activePath === item.href;
    return {
      label: item.label,
      href: item.href,
      active: isActive,
      badge: item.badge,
      icon: (
        <Icon
          className={
            isActive
              ? "h-[18px] w-[18px] text-white flex-shrink-0"
              : "h-[18px] w-[18px] text-slate-600 flex-shrink-0"
          }
          strokeWidth={1.85}
        />
      ),
    };
  }

  return (
    <div className="tt-portal-canvas relative min-h-screen w-full bg-gradient-to-br from-[#EAF0F6] via-[#EEF3F7] to-[#E9F2EE] text-[#0B0F14] flex flex-col md:flex-row">
      {/* Global Synchronized Background Pattern Engine */}
      {!prefs.reducedMotion && prefs.bgPattern === "solar" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
          style={{ opacity: patternOpacity }}
        >
          <SolarSystemOrbit interactive={false} className="w-full h-full" />
        </div>
      )}
      {!prefs.reducedMotion && prefs.bgPattern === "water" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
          style={{ opacity: patternOpacity }}
        >
          <WaterRippleImage fullViewport showControls={false} />
        </div>
      )}
      {(prefs.bgPattern === "matrix" ||
        prefs.bgPattern === "cyber-rain" ||
        prefs.bgPattern === "geometric" ||
        prefs.bgPattern === "stripes") && (
        <UiversePatternLayer
          pattern={prefs.bgPattern}
          opacity={patternOpacity}
        />
      )}

      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody className="tt-sidebar-surface relative z-20 justify-between gap-4 md:sticky md:top-0 md:h-screen bg-white border-r border-slate-200/80">
          <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden pr-0.5">
            {/* Top Brand Row + Persistent Sidebar Pin/Collapse Toggle */}
            <div
              className={`flex items-center ${
                open ? "justify-between px-1" : "flex-col gap-2 justify-center"
              } min-h-[44px]`}
            >
              <Link
                href="/app"
                className="flex items-center justify-center md:justify-start py-1"
              >
                {open ? (
                  <TechTitansLogo
                    variant={isDark ? "light" : "dark"}
                    size="sm"
                  />
                ) : (
                  <Image
                    src="/brand/tech-titans-icon.png"
                    alt="Tech Titans"
                    width={36}
                    height={36}
                    className="h-9 w-9 rounded-xl object-cover shadow-xs"
                  />
                )}
              </Link>

              <button
                type="button"
                onClick={toggleSidebarPinned}
                title={
                  open
                    ? "Collapse sidebar to compact icon rail"
                    : "Expand sidebar with full labels"
                }
                aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
                className="hidden md:grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-slate-200/80 bg-[#F7F7F7] text-slate-600 hover:border-[#0090D0]/40 hover:text-[#0090D0] cursor-pointer"
              >
                {open ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Unified User Identity Card with 3D Avatar */}
            <Link
              href="/app/profile"
              title="Edit Profile & 3D Avatar"
              className={`mt-3 flex items-center rounded-2xl border border-slate-200/80 bg-[#F7F7F7] transition hover:border-[#0090D0]/40 ${
                open ? "gap-2.5 p-2.5" : "justify-center p-1.5 mx-auto"
              }`}
            >
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  alt={profile.full_name || "Profile avatar"}
                  width={36}
                  height={36}
                  unoptimized={avatarSrc.startsWith("https://")}
                  className="h-9 w-9 shrink-0 rounded-xl object-cover ring-2 ring-[#0090D0]/25"
                />
              ) : (
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#0090D0] to-[#17996A] text-xs font-bold text-white shadow-xs">
                  {initials}
                </span>
              )}
              {open && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#0B0F14]">
                    {profile.full_name || profile.email}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <span className="rounded-full bg-[#0090D0]/12 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#0090D0]">
                      {profile.role.replace("_", " ")}
                    </span>
                    {profile.student_code && (
                      <span className="rounded-full bg-[#17996A]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#106E4D]">
                        {profile.student_code}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </Link>

            {/* Unified Grouped Navigation — Identical Across Every Page */}
            <nav
              aria-label="Unified portal navigation"
              className="mt-4 flex flex-col gap-3"
            >
              {navSections.map((section, sIdx) => (
                <div key={section.id} className="space-y-0.5">
                  {open ? (
                    <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                      {section.heading}
                    </p>
                  ) : (
                    sIdx > 0 && (
                      <div className="mx-2 my-1.5 border-t border-slate-200/70" />
                    )
                  )}
                  {section.items.map((item) => (
                    <SidebarLink key={item.href} link={toSidebarLink(item)} />
                  ))}
                </div>
              ))}
            </nav>
          </div>

          <div className="border-t border-slate-100 pt-2.5">
            {open ? (
              <SignOutButton className="w-full" />
            ) : (
              <SignOutButton
                label=""
                className="w-10 h-10 p-0 justify-center mx-auto"
              />
            )}
          </div>
        </SidebarBody>
      </Sidebar>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 p-2.5 pb-24 sm:p-4 sm:pb-24 md:pb-5 lg:p-5">
        <main
          ref={boardRef}
          onPointerMove={handlePointerMove}
          className="tt-portal-board tt-reading-target relative overflow-hidden min-h-[calc(100vh-2.5rem)] rounded-[28px] border border-white/70 bg-[#F7F7F7] p-4 sm:p-7 lg:p-8"
        >
          {/* Cursor-reactive soft glass spotlight */}
          <div
            aria-hidden="true"
            className="tt-spotlight-layer pointer-events-none absolute inset-0 z-0"
            style={{
              background:
                "radial-gradient(520px circle at var(--spot-x, 50%) var(--spot-y, 12%), color-mix(in srgb, var(--tt-accent) 9%, transparent), transparent 65%)",
            }}
          />

          <div className="relative z-10">
            {/* Frosted Hero Bar & Title Plate */}
            <header className="mb-7 rounded-2xl border border-slate-200/80 bg-white/80 p-4 sm:p-5 backdrop-blur-xl shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0090D0]/20 bg-[#0090D0]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#0090D0]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#17996A]" />
                      {areaPlate}
                    </span>
                    {profile.student_code && (
                      <span className="rounded-full border border-slate-200/80 bg-[#F7F7F7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                        {profile.student_code}
                      </span>
                    )}
                    {pktTime && (
                      <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-[#F7F7F7] px-2.5 py-0.5 font-mono text-[10px] text-slate-500">
                        <Clock className="h-3 w-3 text-[#17996A]" />
                        {pktTime} PKT
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[#0090D0] to-[#17996A]"
                    />
                    <h1 className="text-2xl font-semibold tracking-tight text-[#0B0F14] sm:text-3xl">
                      {title}
                    </h1>
                  </div>
                  {subtitle && (
                    <p className="mt-1 pl-4 text-xs sm:text-sm text-slate-600">
                      {subtitle}
                    </p>
                  )}
                </div>

                {/* Tactile Quick Controls Bar */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setTourOpen(true)}
                    title="Open Interactive Portal Guide"
                    aria-label="Open Interactive Portal Guide"
                    className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-[#0090D0]/40 hover:text-[#0090D0] cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleBackgroundPattern}
                    title={`Background Scene: ${activePatternLabel} (click to cycle)`}
                    aria-label={`Cycle background theme scene, current: ${activePatternLabel}`}
                    className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-[#0090D0]/40 hover:text-[#0090D0] cursor-pointer"
                  >
                    <Palette className="h-4 w-4 text-[#0090D0]" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleSound}
                    title={
                      prefs.soundEffects
                        ? `UI Sound Engine: On · ${prefs.soundProfile} (click to mute)`
                        : "UI Sound Engine: Muted (click to enable)"
                    }
                    aria-label={
                      prefs.soundEffects
                        ? "Mute UI sound engine"
                        : "Enable UI sound engine"
                    }
                    className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-[#0090D0]/40 hover:text-[#0090D0] cursor-pointer"
                  >
                    {prefs.soundEffects ? (
                      <Volume2 className="h-4 w-4 text-[#17996A]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                    aria-label={
                      isDark ? "Switch to Light Mode" : "Switch to Dark Mode"
                    }
                    className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-[#0090D0]/40 hover:text-[#0090D0] cursor-pointer"
                  >
                    {isDark ? (
                      <Sun className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                  </button>

                  <NotificationBell />
                  <AccountSettingsMenu profile={profile} />
                </div>
              </div>
            </header>

            <ScrollReveal>{children}</ScrollReveal>
          </div>
        </main>
      </div>

      {/* Unified Mobile Floating Bottom Dock (100% route & theme synced across every screen) */}
      <nav
        aria-label="Mobile quick dock"
        className="md:hidden fixed bottom-3 inset-x-3 z-40 rounded-2xl border border-slate-200/80 bg-white/90 px-2 py-1.5 backdrop-blur-xl shadow-lg"
      >
        <div className="grid grid-cols-5 gap-1">
          {mobileDock.map((item) => {
            const Icon = item.icon;
            const active = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-all ${
                  active
                    ? "bg-[#0090D0] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.9} />
                <span className="truncate max-w-[60px]">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <FirstVisitGuideModal
        openExternal={tourOpen}
        onCloseExternal={() => setTourOpen(false)}
      />
      <TechTitansAssistant />
    </div>
  );
}
