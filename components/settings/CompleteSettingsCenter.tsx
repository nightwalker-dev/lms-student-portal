"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  Download,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  Palette,
  Play,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from "lucide-react";
import type { UserProfile } from "@/lib/rbac/roles";
import {
  PROFILE_AVATAR_OPTIONS,
  resolveProfileAvatar,
} from "@/lib/avatars";
import {
  DEFAULT_PORTAL_PREFERENCES,
  PORTAL_ACCENT_PRESETS,
  PORTAL_BG_PATTERNS,
  PORTAL_SOUND_PROFILES,
  applyPreferencesToDocument,
  type PortalPreferences,
} from "@/lib/preferences";
import {
  playPortalTestSound,
  type PortalSemanticSound,
} from "@/components/providers/GlobalSoundEffects";
import { SignOutButton } from "@/components/shared/SignOutButton";

type CategoryId =
  | "general"
  | "appearance"
  | "account"
  | "security"
  | "notifications"
  | "learning"
  | "guide"
  | "admin";

export type UserPreferences = PortalPreferences;

const DEFAULT_PREFS: UserPreferences = DEFAULT_PORTAL_PREFERENCES;

const NOTIFICATION_TYPES = [
  { type: "announcements", label: "Announcements & Notices" },
  { type: "enrollments", label: "Course & Cohort Enrollments" },
  { type: "assignments", label: "Assignment Deadlines & Feedback" },
  { type: "grades", label: "Published Grades & Results" },
  { type: "attendance", label: "Attendance Alerts (< 75%)" },
  { type: "live_classes", label: "Upcoming Live Classes" },
  { type: "certificates", label: "Certificate Issuance" },
  { type: "security", label: "Critical Security Alerts" },
];

export function CompleteSettingsCenter({
  profile,
  initialPreferences,
  initialNotificationPrefs,
}: {
  profile: UserProfile;
  initialPreferences?: Partial<UserPreferences> | null;
  initialNotificationPrefs?: Array<{
    type: string;
    in_app: boolean;
    email: boolean;
  }>;
}) {
  const isStaff = profile.role === "super_admin" || profile.role === "admin";
  const [active, setActive] = useState<CategoryId>("general");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState(profile.full_name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [city, setCity] = useState(profile.city || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [avatarPath, setAvatarPath] = useState<string | null>(
    resolveProfileAvatar(profile.avatar_path)
  );
  const [prefs, setPrefs] = useState<UserPreferences>({
    ...DEFAULT_PREFS,
    ...(initialPreferences ?? {}),
  });
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  function updatePref<K extends keyof UserPreferences>(
    key: K,
    val: UserPreferences[K]
  ) {
    const next = { ...prefs, [key]: val };
    setPrefs(next);
    applyPreferencesToDocument(next, true, true);
  }

  const [notifPrefs, setNotifPrefs] = useState(() =>
    NOTIFICATION_TYPES.map((nt) => {
      const existing = initialNotificationPrefs?.find((p) => p.type === nt.type);
      return {
        type: nt.type,
        label: nt.label,
        in_app: existing?.in_app ?? true,
        email: existing?.email ?? true,
      };
    })
  );

  const categories: Array<{
    id: CategoryId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "general", label: "General", icon: Globe },
    { id: "appearance", label: "Appearance & Modes", icon: Palette },
    { id: "account", label: "Account & Profile", icon: User },
    { id: "security", label: "Security & Privacy", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "learning", label: "Learning Preferences", icon: BookOpen },
    { id: "guide", label: "Portal Guide & How-To", icon: HelpCircle },
    ...(isStaff
      ? [{ id: "admin" as const, label: "System & Backup", icon: Database }]
      : []),
  ];

  const filteredCats = categories.filter(
    (c) => !search.trim() || c.label.toLowerCase().includes(search.toLowerCase())
  );

  async function saveAll() {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone: phone || null,
          city: city || null,
          bio: bio || null,
          avatar_path: avatarPath,
          preferences: prefs,
          notification_prefs: notifPrefs.map(({ type, in_app, email }) => ({
            type,
            in_app,
            email,
          })),
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        setStatusMsg(j.error?.message ?? "Could not save settings.");
      } else {
        applyPreferencesToDocument(prefs, true);
        setStatusMsg("All settings saved and applied across the portal.");
      }
    } catch {
      setStatusMsg("Network error saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function submitDataRequest(kind: "export" | "deletion") {
    setStatusMsg(null);
    const res = await fetch("/api/data-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
    });
    setStatusMsg(
      res.ok
        ? kind === "export"
          ? "Personal data export request submitted."
          : "Account deletion request submitted for admin review."
        : "Could not submit request."
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search settings..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-[#0090D0] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={saveAll}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Settings Menu */}
        <aside className="lg:col-span-3">
          <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-2 lg:flex-col">
            {filteredCats.map((c) => {
              const Icon = c.icon;
              const on = active === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActive(c.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
                    on
                      ? "bg-[#0090D0] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#0B0F14]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Settings Content */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-9">
          {active === "general" && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold">General &amp; Regional</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Language
                  <select
                    value={prefs.language}
                    onChange={(e) =>
                      setPrefs({ ...prefs, language: e.target.value as "en" | "ur" })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="en">English (Pakistan)</option>
                    <option value="ur">Urdu Labels (RTL-safe text)</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Time Zone
                  <select
                    value={prefs.timezone}
                    onChange={(e) =>
                      setPrefs({ ...prefs, timezone: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="Asia/Karachi">Asia/Karachi (PKT, UTC+5)</option>
                    <option value="UTC">UTC</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Date Format
                  <select
                    value={prefs.dateFormat}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        dateFormat: e.target.value as UserPreferences["dateFormat"],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="DD MMM YYYY">17 Dec 2026</option>
                    <option value="YYYY-MM-DD">2026-12-17</option>
                    <option value="MM/DD/YYYY">12/17/2026</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Time Format
                  <select
                    value={prefs.timeFormat}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        timeFormat: e.target.value as "12h" | "24h",
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="12h">12-hour (02:30 PM)</option>
                    <option value="24h">24-hour (14:30)</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Default Landing Page
                  <select
                    value={prefs.defaultLanding}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        defaultLanding: e.target.value as UserPreferences["defaultLanding"],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="/app">Dashboard Overview</option>
                    <option value="/app/courses">My Courses</option>
                    <option value="/app/schedule">Class Schedule</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Items per Page
                  <select
                    value={prefs.paginationSize}
                    onChange={(e) =>
                      setPrefs({ ...prefs, paginationSize: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value={10}>10 rows</option>
                    <option value={20}>20 rows</option>
                    <option value={50}>50 rows</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {active === "appearance" && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold">
                Appearance, Modes &amp; Accessibility
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Theme Mode
                  <select
                    value={prefs.theme}
                    onChange={(e) =>
                      updatePref(
                        "theme",
                        e.target.value as UserPreferences["theme"]
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="light">Light Mode</option>
                    <option value="dark">Dark Mode</option>
                    <option value="system">Match System</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Interface Density
                  <select
                    value={prefs.density}
                    onChange={(e) =>
                      updatePref(
                        "density",
                        e.target.value as UserPreferences["density"]
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="compact">Compact</option>
                    <option value="comfortable">Comfortable (Default)</option>
                    <option value="spacious">Spacious</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Font Size
                  <select
                    value={prefs.fontSize}
                    onChange={(e) =>
                      updatePref(
                        "fontSize",
                        e.target.value as UserPreferences["fontSize"]
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium (Default)</option>
                    <option value="large">Large (Accessible)</option>
                  </select>
                </label>

                <div className="block text-xs font-medium text-slate-700">
                  Brand Accent Color
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {PORTAL_ACCENT_PRESETS.map((a) => {
                      const on = prefs.accent.toLowerCase() === a.hex;
                      return (
                        <button
                          key={a.hex}
                          type="button"
                          onClick={() => updatePref("accent", a.hex)}
                          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer ${
                            on
                              ? "border-[#0090D0] bg-[#0090D0]/10"
                              : "border-slate-200 bg-[#FAFAFA] hover:bg-slate-100"
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full shadow-xs"
                            style={{ background: a.hex }}
                          />
                          <span className="truncate">{a.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                {[
                  {
                    key: "glassEffect" as const,
                    label: "Frosted Glassmorphism UI",
                    desc: "Soft translucent glass cards, layered depth, and crisp inner borders.",
                  },
                  {
                    key: "ambientMotion" as const,
                    label: "Interactive Cursor Spotlight",
                    desc: "Gentle ambient brand highlight following pointer movement across the board.",
                  },
                  {
                    key: "soundEffects" as const,
                    label: "Tactile Button & Toggle Sounds",
                    desc: "Synthesized Web Audio micro-clicks for buttons, tabs, switches, and forms.",
                  },
                  {
                    key: "highContrast" as const,
                    label: "High-Contrast Mode",
                    desc: "Sharper borders and stronger text contrast (WCAG AAA).",
                  },
                  {
                    key: "readingMode" as const,
                    label: "Reading Focus Mode",
                    desc: "Distraction-free lesson & syllabus presentation.",
                  },
                  {
                    key: "reducedMotion" as const,
                    label: "Reduce Motion",
                    desc: "Minimizes animations and transitions across the portal.",
                  },
                ].map((item) => {
                  const checked = Boolean(prefs[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      onClick={() => updatePref(item.key, !checked)}
                      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-slate-200/80 p-3.5 text-left transition hover:border-[#0090D0]/40 cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-semibold">{item.label}</p>
                        <p className="text-xs text-slate-500">{item.desc}</p>
                      </div>
                      <span
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
                          checked ? "bg-[#17996A]" : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                            checked ? "translate-x-5.5" : "translate-x-1"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}

                <div className="rounded-2xl border border-slate-200/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">
                        Global 3D &amp; Shader Background Scene
                      </p>
                      <p className="text-xs text-slate-500">
                        Synchronized behind the frosted glass board across every
                        page.
                      </p>
                    </div>
                    {prefs.bgPattern !== "none" && (
                      <span className="font-mono text-xs text-[#0090D0]">
                        Intensity:{" "}
                        {Math.round((prefs.bgPatternOpacity ?? 0.24) * 100)}%
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {PORTAL_BG_PATTERNS.map((pat) => {
                      const on = prefs.bgPattern === pat.id;
                      return (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => updatePref("bgPattern", pat.id)}
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                            on
                              ? "border-[#0090D0] bg-[#0090D0]/10"
                              : "border-slate-200 bg-[#FAFAFA] hover:bg-slate-100"
                          }`}
                        >
                          <span className="text-xs font-semibold">
                            {pat.label}
                          </span>
                          <span className="mt-0.5 text-[11px] text-slate-500">
                            {pat.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {prefs.bgPattern !== "none" && (
                    <input
                      type="range"
                      min={0.08}
                      max={0.65}
                      step={0.02}
                      value={prefs.bgPatternOpacity ?? 0.24}
                      onChange={(e) =>
                        updatePref("bgPatternOpacity", Number(e.target.value))
                      }
                      className="w-full accent-[#0090D0] cursor-pointer"
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block rounded-2xl border border-slate-200/80 p-3.5 text-xs font-medium text-slate-700">
                    Task Checkbox Animation
                    <select
                      value={prefs.checkboxStyle}
                      onChange={(e) =>
                        updatePref(
                          "checkboxStyle",
                          e.target.value as "flip" | "neumorphic"
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-xs"
                    >
                      <option value="flip">3D Flip Checkmark</option>
                      <option value="neumorphic">Soft Neumorphic</option>
                    </select>
                  </label>

                  <label className="block rounded-2xl border border-slate-200/80 p-3.5 text-xs font-medium text-slate-700">
                    Route Loader Animation
                    <select
                      value={prefs.loaderStyle}
                      onChange={(e) =>
                        updatePref(
                          "loaderStyle",
                          e.target.value as "clouds" | "minimal"
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-xs"
                    >
                      <option value="clouds">Cloud Speeder Jet</option>
                      <option value="minimal">Minimal Speeder</option>
                    </select>
                  </label>

                  <label className="block rounded-2xl border border-slate-200/80 p-3.5 text-xs font-medium text-slate-700">
                    Login Screen Form Style
                    <select
                      value={prefs.loginFormStyle}
                      onChange={(e) =>
                        updatePref(
                          "loginFormStyle",
                          e.target.value as "glass" | "vault"
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-xs"
                    >
                      <option value="glass">Signal Frosted Glass</option>
                      <option value="vault">Neumorphic Dark Vault</option>
                    </select>
                  </label>
                </div>

                <div className="rounded-2xl border border-slate-200/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold">
                        6-Profile Multi-Channel Sound Engine
                      </span>
                      <p className="text-xs text-slate-500">
                        Select an instrument profile and test semantic sound
                        channels live.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-500">
                      Volume: {Math.round((prefs.soundVolume ?? 0.75) * 100)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {PORTAL_SOUND_PROFILES.map((sp) => {
                      const on = prefs.soundProfile === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            updatePref("soundProfile", sp.id);
                            playPortalTestSound(
                              sp.id,
                              prefs.soundVolume ?? 0.75,
                              "tap"
                            );
                          }}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left cursor-pointer ${
                            on
                              ? "border-[#0090D0] bg-[#0090D0]/10"
                              : "border-slate-200 bg-[#FAFAFA] hover:bg-slate-100"
                          }`}
                        >
                          <div>
                            <p className="text-xs font-semibold">{sp.label}</p>
                            <p className="text-[10px] text-slate-500">
                              {sp.desc}
                            </p>
                          </div>
                          <Play className="h-3.5 w-3.5 shrink-0 text-[#0090D0]" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {(
                      [
                        { ch: "tap", label: "Test Tap" },
                        { ch: "nav", label: "Nav Glide" },
                        { ch: "toggle", label: "Switch Pop" },
                        { ch: "success", label: "Success Chime" },
                        { ch: "delete", label: "Delete Thud" },
                        { ch: "scrollTop", label: "Scroll Shimmer" },
                      ] as Array<{ ch: PortalSemanticSound; label: string }>
                    ).map((btn) => (
                      <button
                        key={btn.ch}
                        type="button"
                        onClick={() =>
                          playPortalTestSound(
                            prefs.soundProfile ?? "crystal",
                            prefs.soundVolume ?? 0.75,
                            btn.ch
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F7F7F7] px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0090D0] hover:text-[#0090D0] cursor-pointer"
                      >
                        <Play className="h-2.5 w-2.5" />
                        {btn.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={prefs.soundVolume ?? 0.75}
                    onChange={(e) =>
                      updatePref("soundVolume", Number(e.target.value))
                    }
                    className="w-full accent-[#0090D0] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {active === "account" && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold">
                Account, Profile &amp; 3D Avatar
              </h2>
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  Select 3D Specialist Profile Icon (click Save Settings to
                  persist)
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  {PROFILE_AVATAR_OPTIONS.map((opt) => {
                    const selected = avatarPath === opt.src;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAvatarPath(opt.src)}
                        className={`relative flex flex-col items-center rounded-2xl border p-2.5 text-center cursor-pointer ${
                          selected
                            ? "border-[#0090D0] bg-[#0090D0]/10"
                            : "border-slate-200 bg-[#FAFAFA] hover:bg-slate-100"
                        }`}
                      >
                        <Image
                          src={opt.src}
                          alt={opt.label}
                          width={52}
                          height={52}
                          className="h-13 w-13 rounded-xl object-cover"
                        />
                        <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold">
                          {opt.label.replace(" (3D)", "")}
                        </span>
                        {selected && (
                          <span className="absolute right-1.5 top-1.5 grid h-4.5 w-4.5 place-items-center rounded-full bg-[#17996A] text-white">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Full Name
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Permanent Student / Employee ID (Immutable)
                  <input
                    type="text"
                    readOnly
                    value={profile.student_code ?? "Assigned on approval"}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 font-mono text-sm text-slate-600"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Phone Number
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  City
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lahore / Karachi / Islamabad"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                  Bio
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  />
                </label>
              </div>
            </div>
          )}

          {active === "security" && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold">
                Security, Privacy &amp; Active Shield Posture
              </h2>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  "Cloudflare Turnstile + Server Token Verification",
                  "PostgreSQL RLS + Immutable TTP-YY-NNNN Trigger",
                  "Sec-Fetch-Site + Same-Origin CSRF Mutation Shield",
                  "Tiered Edge Rate Limiter (Auth / AI / API Buckets)",
                  "Binary Magic-Byte File Upload Verification",
                  "Salted SHA-256 Privacy-Preserving Audit Trail",
                ].map((shield) => (
                  <div
                    key={shield}
                    className="flex items-center gap-2 rounded-xl border border-[#17996A]/25 bg-[#17996A]/8 px-3 py-2 text-xs font-semibold text-[#106E4D]"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#17996A]" />
                    <span>{shield}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Profile Visibility
                  <select
                    value={prefs.profileVisibility}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        profileVisibility: e.target
                          .value as UserPreferences["profileVisibility"],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="private">Private (Staff Only)</option>
                    <option value="cohort">My Cohort Instructors</option>
                    <option value="portal">Tech Titans Portal</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Learning Progress Visibility
                  <select
                    value={prefs.progressVisibility}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        progressVisibility: e.target
                          .value as UserPreferences["progressVisibility"],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="instructors">Me &amp; My Instructors</option>
                    <option value="private">Only Me &amp; Admins</option>
                  </select>
                </label>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-4 space-y-3">
                <h3 className="text-sm font-semibold">Change Password</h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (8+ chars, letters & numbers)"
                    className="flex-1 min-w-[220px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={pwBusy || newPassword.length < 8}
                    onClick={async () => {
                      setPwBusy(true);
                      setStatusMsg(null);
                      const res = await fetch("/api/auth/change-password", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ new_password: newPassword }),
                      });
                      const j = (await res.json()) as {
                        error?: { message?: string };
                      };
                      setStatusMsg(
                        res.ok
                          ? "Password updated successfully."
                          : j.error?.message ?? "Password update failed."
                      );
                      if (res.ok) setNewPassword("");
                      setPwBusy(false);
                    }}
                    className="rounded-xl bg-[#0090D0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#007BB3] disabled:opacity-50 cursor-pointer"
                  >
                    {pwBusy ? "Updating..." : "Update Password"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                <SignOutButton label="Sign out of all devices" />
                <button
                  type="button"
                  onClick={() => submitDataRequest("export")}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Request Personal Data Export
                </button>
                <button
                  type="button"
                  onClick={() => submitDataRequest("deletion")}
                  className="rounded-xl border border-[#C53030]/30 bg-[#C53030]/5 px-4 py-2.5 text-sm font-medium text-[#C53030] hover:bg-[#C53030]/10 cursor-pointer"
                >
                  Request Account Deletion
                </button>
              </div>
            </div>
          )}

          {active === "notifications" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Notification Preferences
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.quietHoursEnabled}
                    onChange={(e) =>
                      setPrefs({ ...prefs, quietHoursEnabled: e.target.checked })
                    }
                    className="accent-[#0090D0]"
                  />
                  Quiet Hours (10 PM – 8 AM PKT)
                </label>
              </div>

              <div className="divide-y divide-slate-100">
                {notifPrefs.map((row, idx) => (
                  <div
                    key={row.type}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <span className="text-sm font-medium text-[#0B0F14]">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-5 text-xs">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={row.in_app}
                          disabled={row.type === "security"}
                          onChange={(e) =>
                            setNotifPrefs((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, in_app: e.target.checked }
                                  : item
                              )
                            )
                          }
                          className="accent-[#0090D0]"
                        />
                        In-App Bell
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={row.email}
                          disabled={row.type === "security"}
                          onChange={(e) =>
                            setNotifPrefs((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, email: e.target.checked }
                                  : item
                              )
                            )
                          }
                          className="accent-[#17996A]"
                        />
                        Email
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "learning" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Learning Preferences</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Default Video Speed
                  <select
                    value={prefs.videoSpeed}
                    onChange={(e) =>
                      setPrefs({
                        ...prefs,
                        videoSpeed: e.target.value as UserPreferences["videoSpeed"],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
                  >
                    <option value="0.75x">0.75x</option>
                    <option value="1x">1.0x (Normal)</option>
                    <option value="1.25x">1.25x</option>
                    <option value="1.5x">1.5x</option>
                    <option value="2x">2.0x</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center justify-between rounded-2xl border border-slate-200/80 p-3.5 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold">Auto-Enable Captions</p>
                  <p className="text-xs text-slate-500">
                    Show subtitles when available on embedded videos.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.captions}
                  onChange={(e) =>
                    setPrefs({ ...prefs, captions: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0090D0]"
                />
              </label>
              <label className="flex items-center justify-between rounded-2xl border border-slate-200/80 p-3.5 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold">Study Reminders</p>
                  <p className="text-xs text-slate-500">
                    Remind me about upcoming deadlines and live classes.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.studyReminders}
                  onChange={(e) =>
                    setPrefs({ ...prefs, studyReminders: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0090D0]"
                />
              </label>
            </div>
          )}

          {active === "guide" && (
            <div className="space-y-4 text-sm leading-relaxed text-slate-700">
              <div className="flex items-center gap-2 text-[#0B0F14]">
                <SlidersHorizontal className="h-5 w-5 text-[#0090D0]" />
                <h2 className="text-lg font-semibold">
                  How to Use Tech Titans Student Portal
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-4">
                  <h3 className="font-semibold text-[#0090D0]">
                    1. Student &amp; Employee IDs (TTP-YY-NNNN)
                  </h3>
                  <p className="mt-1 text-xs">
                    IDs are generated automatically by PostgreSQL sequence when
                    an admin creates a user in <strong>/admin/users</strong> or
                    approves a pending signup in{" "}
                    <strong>/admin/approvals</strong>.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-4">
                  <h3 className="font-semibold text-[#17996A]">
                    2. Course &amp; PowerPoint Uploads
                  </h3>
                  <p className="mt-1 text-xs">
                    Admins &amp; teachers upload PPT/PPTX, PDF, DOCX, XLSX, and
                    MP4 files in <strong>/admin/courses</strong>. Students
                    download them via private signed links in{" "}
                    <strong>/app/materials</strong>.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-4">
                  <h3 className="font-semibold text-[#0090D0]">
                    3. Email Delivery &amp; Verification
                  </h3>
                  <p className="mt-1 text-xs">
                    New signups receive a verification link + 6-digit OTP. Add
                    Resend SMTP in Supabase Dashboard → Authentication → Emails
                    for production email volume.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-4">
                  <h3 className="font-semibold text-[#17996A]">
                    4. Backups &amp; Role Portals
                  </h3>
                  <p className="mt-1 text-xs">
                    Students use <strong>/app</strong>, Instructors use{" "}
                    <strong>/teach</strong>, and Admins use{" "}
                    <strong>/admin</strong> (with JSON Backup Export in System
                    &amp; Backup).
                  </p>
                </div>
              </div>
            </div>
          )}

          {active === "admin" && isStaff && (
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#0090D0]" />
                <h2 className="text-lg font-semibold">
                  System Administration &amp; Backup
                </h2>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-[#F7F7F7] p-5">
                <h3 className="text-sm font-semibold text-[#0B0F14]">
                  Export Portal Backup Snapshot (JSON)
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Downloads a structured JSON backup of courses, cohorts,
                  profiles, enrollments, materials metadata, and announcements.
                  Recorded in append-only audit logs.
                </p>
                <a
                  href="/api/admin/backup"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#17996A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#106E4D]"
                >
                  <Download className="h-4 w-4" />
                  Download Full JSON Backup
                </a>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
