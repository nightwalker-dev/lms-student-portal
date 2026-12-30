"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronRight,
  Contrast,
  GraduationCap,
  Home,
  Layers,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Play,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Type,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { UserProfile } from "@/lib/rbac/roles";
import {
  PROFILE_AVATAR_OPTIONS,
  resolveProfileAvatar,
} from "@/lib/avatars";
import {
  PORTAL_ACCENT_PRESETS,
  PORTAL_BG_PATTERNS,
  PORTAL_SOUND_PROFILES,
  applyPreferencesToDocument,
  readCachedPreferences,
  type PortalPreferences,
} from "@/lib/preferences";
import { playPortalTestSound } from "@/components/providers/GlobalSoundEffects";

type Submenu = "main" | "appearance" | "scenes" | "display" | "sound" | "avatar";

export function AccountSettingsMenu({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submenu, setSubmenu] = useState<Submenu>("main");
  const [avatarSrc, setAvatarSrc] = useState<string | null>(() =>
    resolveProfileAvatar(profile.avatar_path)
  );
  const [prefs, setPrefs] = useState<PortalPreferences>(() =>
    readCachedPreferences()
  );
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarSrc(resolveProfileAvatar(profile.avatar_path));
  }, [profile.avatar_path]);

  useEffect(() => {
    const onSync = (e: Event) => {
      const ce = e as CustomEvent<PortalPreferences>;
      if (ce.detail) setPrefs(ce.detail);
    };
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setSubmenu("main");
      }
    };
    window.addEventListener("ttsp:preferences", onSync);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("ttsp:preferences", onSync);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  function updateQuickPref(patch: Partial<PortalPreferences>) {
    const next = applyPreferencesToDocument(patch, true, true);
    setPrefs(next);
  }

  async function selectAvatar(src: string | null) {
    setAvatarSrc(src);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatar_path: src }),
    }).catch(() => {});
    router.refresh();
  }

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  const initials =
    (profile.full_name || profile.email)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "TT";

  const isStaff = profile.role === "super_admin" || profile.role === "admin";
  const isTeacher = isStaff || profile.role === "teacher";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setSubmenu("main");
        }}
        aria-label="Account and quick settings menu"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-left shadow-xs transition hover:border-[#0090D0]/50 cursor-pointer"
      >
        {avatarSrc ? (
          <Image
            src={avatarSrc}
            alt={profile.full_name || "Account"}
            width={32}
            height={32}
            unoptimized={avatarSrc.startsWith("https://")}
            className="h-8 w-8 rounded-full object-cover ring-2 ring-[#0090D0]/25"
          />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0090D0]/12 text-xs font-bold text-[#0090D0]">
            {initials}
          </span>
        )}
        <span className="hidden sm:block leading-tight">
          <span className="block max-w-[120px] truncate text-xs font-semibold text-[#0B0F14]">
            {profile.full_name || "Account"}
          </span>
          <span className="block font-mono text-[10px] text-slate-500">
            {profile.student_code ?? profile.role}
          </span>
        </span>
        <Settings className="h-3.5 w-3.5 text-slate-500" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-12 z-50 w-[min(92vw,324px)] overflow-hidden rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-xl p-2 shadow-2xl"
          >
            {submenu === "main" && (
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 rounded-xl bg-[#F7F7F7] px-3 py-2.5">
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt="Avatar"
                      width={38}
                      height={38}
                      unoptimized={avatarSrc.startsWith("https://")}
                      className="h-9.5 w-9.5 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="grid h-9.5 w-9.5 place-items-center rounded-xl bg-[#0090D0] text-xs font-bold text-white">
                      {initials}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#0B0F14]">
                      {profile.full_name || "Tech Titans User"}
                    </p>
                    <p className="truncate font-mono text-[10px] text-slate-500">
                      {profile.email}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="rounded-full bg-[#0090D0]/12 px-2 py-0.5 text-[9px] font-semibold uppercase text-[#0090D0]">
                        {profile.role.replace("_", " ")}
                      </span>
                      {profile.student_code && (
                        <span className="rounded-full bg-[#17996A]/12 px-2 py-0.5 font-mono text-[9px] font-semibold text-[#106E4D]">
                          {profile.student_code}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSubmenu("avatar")}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-[#0090D0]" />
                    3D Profile Avatar Pack
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setSubmenu("appearance")}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Palette className="h-4 w-4 text-[#0090D0]" />
                    Theme &amp; Accent Colors
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setSubmenu("scenes")}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Layers className="h-4 w-4 text-[#17996A]" />
                    3D &amp; Shader Background Scenes
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setSubmenu("display")}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Type className="h-4 w-4 text-[#17996A]" />
                    Glass, Motion &amp; UI Styles
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setSubmenu("sound")}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    {prefs.soundEffects ? (
                      <Volume2 className="h-4 w-4 text-[#0090D0]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    )}
                    Multi-Channel Sound Engine
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <div className="my-1 border-t border-slate-100" />

                <Link
                  href="/app/profile"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <User className="h-4 w-4 text-slate-500" />
                  Profile &amp; Password Center
                </Link>

                <Link
                  href="/app/settings"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Settings className="h-4 w-4 text-slate-500" />
                  Full Settings Studio
                </Link>

                {(isStaff || isTeacher) && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <Link
                      href="/app"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Home className="h-4 w-4 text-[#0090D0]" />
                      Command Deck (/app)
                    </Link>
                    {isTeacher && (
                      <Link
                        href="/teach"
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <GraduationCap className="h-4 w-4 text-[#17996A]" />
                        Instructor Studio (/teach)
                      </Link>
                    )}
                    {isStaff && (
                      <Link
                        href="/admin"
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <ShieldCheck className="h-4 w-4 text-[#0090D0]" />
                        Admin Command (/admin)
                      </Link>
                    )}
                  </>
                )}

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#C53030] hover:bg-[#C53030]/8 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}

            {submenu === "avatar" && (
              <div className="space-y-2 p-1">
                <button
                  type="button"
                  onClick={() => setSubmenu("main")}
                  className="text-xs font-semibold text-[#0090D0] hover:underline cursor-pointer"
                >
                  ← Back
                </button>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  3D Specialist Avatars
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {PROFILE_AVATAR_OPTIONS.map((opt) => {
                    const active = avatarSrc === opt.src;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectAvatar(opt.src)}
                        className={`flex flex-col items-center rounded-xl border p-2 text-center cursor-pointer ${
                          active
                            ? "border-[#0090D0] bg-[#0090D0]/10"
                            : "border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <Image
                          src={opt.src}
                          alt={opt.label}
                          width={42}
                          height={42}
                          className="h-10.5 w-10.5 rounded-xl object-cover"
                        />
                        <span className="mt-1 line-clamp-1 text-[10px] font-semibold">
                          {opt.label.split(" ")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {submenu === "appearance" && (
              <div className="space-y-2 p-1">
                <button
                  type="button"
                  onClick={() => setSubmenu("main")}
                  className="text-xs font-semibold text-[#0090D0] hover:underline cursor-pointer"
                >
                  ← Back
                </button>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Color Theme (Synced Everywhere)
                </p>
                {(
                  [
                    { id: "light", label: "Light Mode", icon: Sun },
                    { id: "dark", label: "Dark Mode", icon: Moon },
                    { id: "system", label: "System Default", icon: Monitor },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const on = prefs.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateQuickPref({ theme: t.id })}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon className="h-4 w-4 text-slate-600" />
                        {t.label}
                      </span>
                      {on && <Check className="h-3.5 w-3.5 text-[#0090D0]" />}
                    </button>
                  );
                })}

                <p className="pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Brand Accent
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PORTAL_ACCENT_PRESETS.map((a) => {
                    const on = prefs.accent.toLowerCase() === a.hex;
                    return (
                      <button
                        key={a.hex}
                        type="button"
                        onClick={() => updateQuickPref({ accent: a.hex })}
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-[11px] font-medium cursor-pointer ${
                          on
                            ? "border-[#0090D0] bg-[#0090D0]/8"
                            : "border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full shadow-xs"
                            style={{ background: a.hex }}
                          />
                          <span className="truncate">{a.label}</span>
                        </span>
                        {on && (
                          <Check className="h-3 w-3 shrink-0 text-[#0090D0]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {submenu === "scenes" && (
              <div className="space-y-2 p-1">
                <button
                  type="button"
                  onClick={() => setSubmenu("main")}
                  className="text-xs font-semibold text-[#0090D0] hover:underline cursor-pointer"
                >
                  ← Back
                </button>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Global Background Scene
                </p>
                <div className="space-y-1 max-h-[240px] overflow-y-auto pr-0.5">
                  {PORTAL_BG_PATTERNS.map((pat) => {
                    const on = prefs.bgPattern === pat.id;
                    return (
                      <button
                        key={pat.id}
                        type="button"
                        onClick={() => updateQuickPref({ bgPattern: pat.id })}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left cursor-pointer ${
                          on
                            ? "border-[#0090D0] bg-[#0090D0]/10"
                            : "border-slate-200/70 hover:bg-slate-100"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{pat.label}</p>
                          <p className="text-[10px] text-slate-500">
                            {pat.desc}
                          </p>
                        </div>
                        {on && <Check className="h-3.5 w-3.5 text-[#0090D0]" />}
                      </button>
                    );
                  })}
                </div>
                {prefs.bgPattern !== "none" && (
                  <div className="pt-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Scene Intensity</span>
                      <span>
                        {Math.round((prefs.bgPatternOpacity ?? 0.24) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.08}
                      max={0.6}
                      step={0.02}
                      value={prefs.bgPatternOpacity ?? 0.24}
                      onChange={(e) =>
                        updateQuickPref({
                          bgPatternOpacity: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#0090D0] cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {submenu === "display" && (
              <div className="space-y-2 p-1">
                <button
                  type="button"
                  onClick={() => setSubmenu("main")}
                  className="text-xs font-semibold text-[#0090D0] hover:underline cursor-pointer"
                >
                  ← Back
                </button>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Text Scale &amp; Density
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {(["small", "medium", "large"] as const).map((fs) => (
                    <button
                      key={fs}
                      type="button"
                      onClick={() => updateQuickPref({ fontSize: fs })}
                      className={`rounded-lg py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                        prefs.fontSize === fs
                          ? "bg-[#0090D0] text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {fs}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(["compact", "comfortable", "spacious"] as const).map(
                    (d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateQuickPref({ density: d })}
                        className={`rounded-lg py-1.5 text-[11px] font-semibold capitalize cursor-pointer ${
                          prefs.density === d
                            ? "bg-[#17996A] text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {d}
                      </button>
                    )
                  )}
                </div>

                <p className="pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Checkbox &amp; Loader Craft
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: "flip", label: "3D Flip Check" },
                      { id: "neumorphic", label: "Neumorphic" },
                    ] as const
                  ).map((cb) => (
                    <button
                      key={cb.id}
                      type="button"
                      onClick={() => updateQuickPref({ checkboxStyle: cb.id })}
                      className={`rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer ${
                        prefs.checkboxStyle === cb.id
                          ? "bg-[#0090D0] text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {cb.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuickPref({ glassEffect: !prefs.glassEffect })
                    }
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                  >
                    <span>Frosted Glassmorphism</span>
                    {prefs.glassEffect && (
                      <Check className="h-3.5 w-3.5 text-[#17996A]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateQuickPref({ ambientMotion: !prefs.ambientMotion })
                    }
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                  >
                    <span>Cursor Spotlight Motion</span>
                    {prefs.ambientMotion && (
                      <Check className="h-3.5 w-3.5 text-[#17996A]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateQuickPref({ highContrast: !prefs.highContrast })
                    }
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Contrast className="h-4 w-4" />
                      High-Contrast Mode
                    </span>
                    {prefs.highContrast && (
                      <Check className="h-3.5 w-3.5 text-[#0090D0]" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {submenu === "sound" && (
              <div className="space-y-2.5 p-2">
                <button
                  type="button"
                  onClick={() => setSubmenu("main")}
                  className="text-xs font-semibold text-[#0090D0] hover:underline cursor-pointer"
                >
                  ← Back
                </button>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  9-Channel Audio Synthesizer
                </p>

                <button
                  type="button"
                  onClick={() =>
                    updateQuickPref({ soundEffects: !prefs.soundEffects })
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-slate-50"
                >
                  <span className="inline-flex items-center gap-2">
                    {prefs.soundEffects ? (
                      <Volume2 className="h-4 w-4 text-[#17996A]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    )}
                    Master UI Sound Engine
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      prefs.soundEffects
                        ? "bg-[#17996A]/15 text-[#106E4D]"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {prefs.soundEffects ? "On" : "Off"}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-1.5">
                  {PORTAL_SOUND_PROFILES.map((sp) => {
                    const on = prefs.soundProfile === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          updateQuickPref({
                            soundProfile: sp.id,
                            soundEffects: true,
                          });
                          playPortalTestSound(
                            sp.id,
                            prefs.soundVolume ?? 0.75,
                            "tap"
                          );
                        }}
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                          on
                            ? "border-[#0090D0] bg-[#0090D0]/10 text-[#0090D0]"
                            : "border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span className="truncate">{sp.label}</span>
                        <Play className="h-3 w-3 shrink-0 opacity-65" />
                      </button>
                    );
                  })}
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                    <span>Master Volume</span>
                    <span className="font-mono">
                      {Math.round((prefs.soundVolume ?? 0.75) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={prefs.soundVolume ?? 0.75}
                    onChange={(e) =>
                      updateQuickPref({
                        soundVolume: Number(e.target.value),
                        soundEffects: true,
                      })
                    }
                    className="w-full accent-[#0090D0] cursor-pointer"
                  />
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
