export type BackgroundPatternMode =
  | "none"
  | "solar"
  | "water"
  | "matrix"
  | "cyber-rain"
  | "geometric"
  | "stripes";

export type SoundProfileMode =
  | "crystal"
  | "mechanical"
  | "wood"
  | "scifi"
  | "orchestral"
  | "arcade";

export interface PortalPreferences {
  language: "en" | "ur";
  timezone: string;
  dateFormat: "DD MMM YYYY" | "YYYY-MM-DD" | "MM/DD/YYYY";
  timeFormat: "12h" | "24h";
  defaultLanding: "/app" | "/app/courses" | "/app/schedule";
  paginationSize: number;
  theme: "light" | "dark" | "system";
  accent: string;
  density: "compact" | "comfortable" | "spacious";
  fontSize: "small" | "medium" | "large";
  reducedMotion: boolean;
  highContrast: boolean;
  readingMode: boolean;
  soundEffects: boolean;
  soundVolume: number;
  soundProfile: SoundProfileMode;
  glassEffect: boolean;
  ambientMotion: boolean;
  bgPattern: BackgroundPatternMode;
  bgPatternOpacity: number;
  checkboxStyle: "flip" | "neumorphic";
  loaderStyle: "clouds" | "minimal";
  loginFormStyle: "glass" | "vault";
  videoSpeed: "0.75x" | "1x" | "1.25x" | "1.5x" | "2x";
  captions: boolean;
  studyReminders: boolean;
  profileVisibility: "private" | "cohort" | "portal";
  progressVisibility: "private" | "instructors";
  quietHoursEnabled: boolean;
  updatedAt?: number;
}

export const DEFAULT_PORTAL_PREFERENCES: PortalPreferences = {
  language: "en",
  timezone: "Asia/Karachi",
  dateFormat: "DD MMM YYYY",
  timeFormat: "12h",
  defaultLanding: "/app",
  paginationSize: 20,
  theme: "light",
  accent: "#0090d0",
  density: "comfortable",
  fontSize: "medium",
  reducedMotion: false,
  highContrast: false,
  readingMode: false,
  soundEffects: true,
  soundVolume: 0.75,
  soundProfile: "crystal",
  glassEffect: true,
  ambientMotion: true,
  bgPattern: "none",
  bgPatternOpacity: 0.24,
  checkboxStyle: "flip",
  loaderStyle: "clouds",
  loginFormStyle: "glass",
  videoSpeed: "1x",
  captions: true,
  studyReminders: true,
  profileVisibility: "cohort",
  progressVisibility: "instructors",
  quietHoursEnabled: false,
  updatedAt: 0,
};

export const PORTAL_ACCENT_PRESETS = [
  { hex: "#0090d0", label: "Tech Titans Blue" },
  { hex: "#17996a", label: "Emerald Green" },
  { hex: "#106e4d", label: "Deep Forest" },
  { hex: "#0284c7", label: "Ocean Cyan" },
  { hex: "#2563eb", label: "Sapphire Blue" },
  { hex: "#b7791f", label: "Warm Gold" },
] as const;

export const PORTAL_SOUND_PROFILES: Array<{
  id: SoundProfileMode;
  label: string;
  desc: string;
}> = [
  { id: "crystal", label: "Crystal Glass", desc: "Harmonic glass resonance" },
  { id: "mechanical", label: "Tactile Switch", desc: "Crisp custom keycap thock" },
  { id: "wood", label: "Warm Marimba", desc: "Organic acoustic wood block" },
  { id: "scifi", label: "Cyber Telemetry", desc: "Futuristic synth pulse" },
  { id: "orchestral", label: "Harp Chime", desc: "Soft concert bell pluck" },
  { id: "arcade", label: "Retro Chiptune", desc: "Playful 16-bit square blip" },
];

export const PORTAL_BG_PATTERNS: Array<{
  id: BackgroundPatternMode;
  label: string;
  desc: string;
}> = [
  { id: "none", label: "Clean Glass", desc: "Serene frosted minimal studio" },
  { id: "solar", label: "3D Solar Orbit", desc: "Interactive Three.js planet system" },
  { id: "water", label: "Water Ripple", desc: "WebGL liquid refraction canvas" },
  { id: "matrix", label: "Matrix Rain", desc: "Digital emerald katakana stream" },
  { id: "cyber-rain", label: "Cyber Starfall", desc: "Accent neon starfall trails" },
  { id: "geometric", label: "Conic Mosaic", desc: "Architectural geometric tiles" },
  { id: "stripes", label: "Kinetic Stripes", desc: "Diagonal dual-tone ribbons" },
];

export const PREFERENCES_STORAGE_KEY = "ttsp_preferences_v1";

export function resolveEffectiveDark(
  theme: PortalPreferences["theme"]
): boolean {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function readCachedPreferences(): PortalPreferences {
  if (typeof window === "undefined") return DEFAULT_PORTAL_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PORTAL_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<PortalPreferences>;
    return { ...DEFAULT_PORTAL_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_PORTAL_PREFERENCES;
  }
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleServerPreferenceSync(prefs: PortalPreferences) {
  if (typeof window === "undefined") return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: prefs }),
    }).catch(() => {
      // Unauthenticated pages ignore silently
    });
  }, 260);
}

export function applyPreferencesToDocument(
  partial: Partial<PortalPreferences>,
  persistLocal = true,
  syncServer = false
): PortalPreferences {
  const current = readCachedPreferences();
  const next: PortalPreferences = {
    ...current,
    ...partial,
    updatedAt: persistLocal
      ? partial.updatedAt ?? Date.now()
      : partial.updatedAt ?? current.updatedAt ?? 0,
  };

  if (typeof document !== "undefined") {
    const root = document.documentElement;
    const isDark = resolveEffectiveDark(next.theme);

    root.classList.toggle("dark", isDark);
    root.style.colorScheme = isDark ? "dark" : "light";
    root.classList.toggle("tt-high-contrast", Boolean(next.highContrast));
    root.classList.toggle("tt-reading-mode", Boolean(next.readingMode));
    root.classList.toggle("tt-reduce-motion", Boolean(next.reducedMotion));
    root.classList.toggle("tt-glass", next.glassEffect !== false);
    root.classList.toggle("tt-ambient", next.ambientMotion !== false);

    root.dataset.density = next.density;
    root.dataset.fontsize = next.fontSize;
    root.dataset.bgpattern = next.bgPattern;

    if (next.accent && /^#[0-9a-fA-F]{6}$/.test(next.accent)) {
      root.style.setProperty("--tt-accent", next.accent);
      root.style.setProperty("--tt-blue", next.accent);
    }
  }

  if (persistLocal && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify(next)
      );
      window.dispatchEvent(
        new CustomEvent("ttsp:preferences", { detail: next })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  if (syncServer) {
    scheduleServerPreferenceSync(next);
  }

  return next;
}
