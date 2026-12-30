"use client";

import { useEffect } from "react";
import { defineSound, type Sound } from "@/components/ui/beui-poll-vote";
import {
  readCachedPreferences,
  type SoundProfileMode,
} from "@/lib/preferences";

export type PortalSemanticSound =
  | "tap"
  | "nav"
  | "toggle"
  | "success"
  | "delete"
  | "modalOpen"
  | "modalClose"
  | "scrollTop"
  | "alert";

const TAP_SOUNDS: Record<SoundProfileMode, Sound> = {
  crystal: defineSound({
    name: "CrystalTap",
    duration: 0.06,
    vary: 0.025,
    room: 0.1,
    build: (v) => {
      v.click({ freq: 4400, q: 2.8, decay: 0.003, gain: 0.32 });
      v.strike({ freq: 1180, material: "glass", decay: 0.04, gain: 0.28 });
    },
  }),
  mechanical: defineSound({
    name: "MechSwitch",
    duration: 0.048,
    vary: 0.03,
    room: 0.05,
    build: (v) => {
      v.click({ freq: 5200, q: 2.1, decay: 0.004, gain: 0.44 });
      v.strike({
        freq: 1950,
        material: "metal",
        bend: 1.08,
        decay: 0.022,
        gain: 0.25,
      });
      v.strike({ freq: 410, material: "plastic", decay: 0.015, gain: 0.3 });
    },
  }),
  wood: defineSound({
    name: "WarmWood",
    duration: 0.055,
    vary: 0.03,
    room: 0.08,
    build: (v) => {
      v.click({ freq: 2900, q: 2.2, decay: 0.003, gain: 0.32 });
      v.strike({
        freq: 560,
        material: "wood",
        bend: 1.12,
        decay: 0.028,
        gain: 0.36,
      });
    },
  }),
  scifi: defineSound({
    name: "SciFiPulse",
    duration: 0.07,
    vary: 0.02,
    room: 0.13,
    build: (v) => {
      v.tone({
        type: "sine",
        freq: 880,
        to: 1360,
        attack: 0.002,
        decay: 0.048,
        gain: 0.25,
      });
      v.click({ freq: 4800, q: 3.2, decay: 0.003, gain: 0.22 });
    },
  }),
  orchestral: defineSound({
    name: "HarpChime",
    duration: 0.11,
    vary: 0.02,
    room: 0.16,
    build: (v) => {
      v.strike({ freq: 1046.5, material: "bell", decay: 0.075, gain: 0.26 });
      v.strike({
        freq: 1567.98,
        material: "glass",
        at: 0.018,
        decay: 0.07,
        gain: 0.18,
      });
    },
  }),
  arcade: defineSound({
    name: "ArcadeBlip",
    duration: 0.065,
    vary: 0.025,
    room: 0.05,
    build: (v) => {
      v.tone({
        type: "triangle",
        freq: 660,
        to: 990,
        attack: 0.001,
        decay: 0.048,
        gain: 0.28,
      });
    },
  }),
};

const NAV_SWOOSH_SOUND = defineSound({
  name: "SidebarNavGlide",
  duration: 0.095,
  vary: 0.02,
  room: 0.12,
  build: (v) => {
    v.tone({
      type: "sine",
      freq: 540,
      to: 840,
      attack: 0.003,
      decay: 0.065,
      gain: 0.2,
    });
    v.strike({
      freq: 1318.5,
      material: "glass",
      at: 0.015,
      decay: 0.055,
      gain: 0.2,
    });
  },
});

const TOGGLE_SOUND = defineSound({
  name: "HarmonicToggle",
  duration: 0.075,
  vary: 0.02,
  room: 0.09,
  build: (v) => {
    v.click({ freq: 4600, q: 2.9, decay: 0.003, gain: 0.3 });
    v.strike({ freq: 920, material: "bell", decay: 0.045, gain: 0.26 });
  },
});

const SUCCESS_ARPEGGIO = defineSound({
  name: "SuccessArpeggio",
  duration: 0.24,
  room: 0.15,
  build: (v) => {
    v.strike({ freq: 783.99, material: "glass", decay: 0.075, gain: 0.22 });
    v.strike({
      freq: 987.77,
      material: "glass",
      at: 0.045,
      decay: 0.08,
      gain: 0.23,
    });
    v.strike({
      freq: 1318.51,
      material: "bell",
      at: 0.092,
      decay: 0.12,
      gain: 0.26,
    });
  },
});

const DELETE_THUD = defineSound({
  name: "CushionedDelete",
  duration: 0.11,
  room: 0.07,
  build: (v) => {
    v.tone({
      type: "sine",
      freq: 380,
      to: 165,
      attack: 0.002,
      decay: 0.085,
      gain: 0.28,
    });
    v.strike({ freq: 290, material: "wood", decay: 0.04, gain: 0.22 });
  },
});

const MODAL_OPEN_CHIME = defineSound({
  name: "ModalOpenAir",
  duration: 0.14,
  room: 0.14,
  build: (v) => {
    v.tone({
      type: "sine",
      freq: 440,
      to: 880,
      attack: 0.004,
      decay: 0.09,
      gain: 0.2,
    });
    v.strike({
      freq: 1174.66,
      material: "glass",
      at: 0.03,
      decay: 0.08,
      gain: 0.22,
    });
  },
});

const MODAL_CLOSE_CHIME = defineSound({
  name: "ModalCloseAir",
  duration: 0.11,
  room: 0.1,
  build: (v) => {
    v.tone({
      type: "sine",
      freq: 760,
      to: 420,
      attack: 0.002,
      decay: 0.075,
      gain: 0.18,
    });
  },
});

const SCROLL_TOP_SHIMMER = defineSound({
  name: "ScrollTopShimmer",
  duration: 0.22,
  room: 0.16,
  build: (v) => {
    v.tone({
      type: "sine",
      freq: 523.25,
      to: 1046.5,
      attack: 0.005,
      decay: 0.16,
      gain: 0.2,
    });
    v.strike({
      freq: 1567.98,
      material: "glass",
      at: 0.06,
      decay: 0.11,
      gain: 0.22,
    });
  },
});

const ALERT_TONE = defineSound({
  name: "GuardAlert",
  duration: 0.15,
  room: 0.08,
  build: (v) => {
    v.strike({ freq: 520, material: "metal", decay: 0.055, gain: 0.22 });
    v.strike({
      freq: 440,
      material: "metal",
      at: 0.06,
      decay: 0.07,
      gain: 0.22,
    });
  },
});

const HOVER_AIR_TICK = defineSound({
  name: "HoverMicroTick",
  duration: 0.022,
  vary: 0.02,
  room: 0.03,
  build: (v) => {
    v.click({ freq: 5600, q: 3.4, decay: 0.002, gain: 0.09 });
  },
});

export function playPortalTestSound(
  profile: SoundProfileMode = "crystal",
  volume = 0.75,
  channel: PortalSemanticSound = "tap"
) {
  const vol = Math.min(1, Math.max(0.1, volume));
  if (channel === "nav") return NAV_SWOOSH_SOUND.play({ volume: vol });
  if (channel === "toggle") return TOGGLE_SOUND.play({ volume: vol });
  if (channel === "success") return SUCCESS_ARPEGGIO.play({ volume: vol });
  if (channel === "delete") return DELETE_THUD.play({ volume: vol });
  if (channel === "modalOpen") return MODAL_OPEN_CHIME.play({ volume: vol });
  if (channel === "modalClose") return MODAL_CLOSE_CHIME.play({ volume: vol });
  if (channel === "scrollTop") return SCROLL_TOP_SHIMMER.play({ volume: vol });
  if (channel === "alert") return ALERT_TONE.play({ volume: vol });
  const snd = TAP_SOUNDS[profile] ?? TAP_SOUNDS.crystal;
  snd.play({ volume: vol });
}

export function GlobalSoundEffects() {
  useEffect(() => {
    let lastHoverTime = 0;

    const onSemanticSound = (e: Event) => {
      const prefs = readCachedPreferences();
      if (!prefs.soundEffects || prefs.soundVolume <= 0) return;
      const ce = e as CustomEvent<PortalSemanticSound>;
      const kind = ce.detail ?? "tap";
      playPortalTestSound(
        prefs.soundProfile ?? "crystal",
        prefs.soundVolume ?? 0.75,
        kind
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const prefs = readCachedPreferences();
      if (!prefs.soundEffects || prefs.soundVolume <= 0) return;

      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(
        'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="switch"], summary, input[type="checkbox"], input[type="radio"]'
      ) as HTMLElement | null;

      if (!interactive) return;
      if (
        interactive instanceof HTMLButtonElement &&
        interactive.disabled
      ) {
        return;
      }

      // Skip double-playing if element fires its own explicit data-sound semantic event
      const explicitSound = interactive.dataset.sound as
        | PortalSemanticSound
        | undefined;
      const vol = Math.min(1, Math.max(0.05, prefs.soundVolume ?? 0.75));
      const profile = prefs.soundProfile ?? "crystal";

      if (explicitSound) {
        playPortalTestSound(profile, vol, explicitSound);
        return;
      }

      if (
        interactive.tagName === "INPUT" ||
        interactive.getAttribute("role") === "switch"
      ) {
        TOGGLE_SOUND.play({ volume: vol });
      } else if (
        interactive.tagName === "A" &&
        interactive.closest("aside, nav")
      ) {
        NAV_SWOOSH_SOUND.play({ volume: vol });
      } else {
        (TAP_SOUNDS[profile] ?? TAP_SOUNDS.crystal).play({ volume: vol });
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      const now = Date.now();
      if (now - lastHoverTime < 90) return;
      const prefs = readCachedPreferences();
      if (!prefs.soundEffects || prefs.soundVolume <= 0 || prefs.reducedMotion) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const navLink = target?.closest("aside nav a[href]");
      if (!navLink) return;
      lastHoverTime = now;
      HOVER_AIR_TICK.play({
        volume: Math.min(0.6, (prefs.soundVolume ?? 0.75) * 0.55),
      });
    };

    const onSubmit = () => {
      const prefs = readCachedPreferences();
      if (!prefs.soundEffects || prefs.soundVolume <= 0) return;
      const vol = Math.min(1, Math.max(0.05, prefs.soundVolume ?? 0.75));
      SUCCESS_ARPEGGIO.play({ volume: vol });
    };

    window.addEventListener("ttsp:sound", onSemanticSound);
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("submit", onSubmit, { passive: true });

    return () => {
      window.removeEventListener("ttsp:sound", onSemanticSound);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("submit", onSubmit);
    };
  }, []);

  return null;
}
