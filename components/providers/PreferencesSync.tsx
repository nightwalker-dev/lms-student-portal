"use client";

import { useEffect } from "react";
import {
  applyPreferencesToDocument,
  readCachedPreferences,
  type PortalPreferences,
} from "@/lib/preferences";

export function PreferencesSync() {
  useEffect(() => {
    const localInitial = readCachedPreferences();
    applyPreferencesToDocument(localInitial, false, false);

    // Listen to OS dark/light changes when user picked "system"
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemThemeChange = () => {
      const latest = readCachedPreferences();
      if (latest.theme === "system") {
        applyPreferencesToDocument(latest, false, false);
      }
    };
    media.addEventListener("change", onSystemThemeChange);

    // Sync across browser tabs
    const onStorage = (e: StorageEvent) => {
      if (e.key === "ttsp_preferences_v1" && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Partial<PortalPreferences>;
          applyPreferencesToDocument(parsed, false, false);
        } catch {
          // Ignore malformed storage
        }
      }
    };
    window.addEventListener("storage", onStorage);

    // Fetch server preferences ONCE, and ONLY apply if server timestamp is newer
    // than local changes (prevents stale DB fetch from reverting a fresh theme switch!)
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.profile?.preferences) return;
        const serverPrefs = json.profile
          .preferences as Partial<PortalPreferences>;
        const currentLocal = readCachedPreferences();
        const localTs = currentLocal.updatedAt ?? 0;
        const serverTs = serverPrefs.updatedAt ?? 0;

        if (localTs === 0 || serverTs > localTs) {
          applyPreferencesToDocument(
            { ...serverPrefs, updatedAt: serverTs || Date.now() },
            true,
            false
          );
        }
      })
      .catch(() => {
        // Unauthenticated routes ignore 401 silently
      });

    return () => {
      active = false;
      media.removeEventListener("change", onSystemThemeChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}
