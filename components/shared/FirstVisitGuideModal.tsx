"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Palette,
  ShieldCheck,
  Volume2,
  X,
} from "lucide-react";

const TOUR_STORAGE_KEY = "ttsp_welcome_tour_v2_seen";

const STEPS = [
  {
    icon: ShieldCheck,
    badge: "Step 1 of 4 · Permanent Identity",
    title: "Welcome to Tech Titans Student Portal",
    body: "Every approved learner, instructor, and administrator receives an immutable Tech Titans ID (TTP-YY-NNNN) shown in your header title plate, profile, attendance exports, and verified certificates.",
  },
  {
    icon: BookOpen,
    badge: "Step 2 of 4 · Unified Learning Hub",
    title: "Courses, PDFs, Google Drive, Quizzes & Polls",
    body: "Explore all 8 official Tech Titans programs with rich photography, track milestones in your Learning Plan (/app/plan), vote in Live Polls (/app/polls), view PKT quizzes & events (/app/schedule), and access private PDFs & Google Drive folders (/app/materials).",
  },
  {
    icon: Palette,
    badge: "Step 3 of 4 · Unified Theme & 3D Studio",
    title: "One Synchronized Theme Across Every Tab",
    body: "Customize Light/Dark mode, 6 Brand Accents, Frosted Glassmorphism, 3D Solar System & Matrix/Cyber/Water-Ripple backgrounds, and tactile UI click sound profiles from the top bar or Settings Center — synced seamlessly across every page.",
  },
  {
    icon: Volume2,
    badge: "Step 4 of 4 · Multilingual TitanBot",
    title: "Need Help Anytime? Ask TitanBot!",
    body: "Click the 3D TitanBot mascot in the bottom-right corner to ask anything about Tech Titans in English, Roman Urdu, اردو, العربية, or Español.",
  },
] as const;

export function FirstVisitGuideModal({
  openExternal,
  onCloseExternal,
}: {
  openExternal?: boolean;
  onCloseExternal?: () => void;
}) {
  const [autoOpen, setAutoOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(TOUR_STORAGE_KEY);
      if (!seen) {
        setAutoOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const isOpen = Boolean(openExternal || autoOpen);

  function closeTour() {
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } catch {
      // Ignore
    }
    setAutoOpen(false);
    setStep(0);
    onCloseExternal?.();
  }

  const current = STEPS[step] ?? STEPS[0];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] grid place-items-center bg-black/55 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Tech Titans Portal Quick Tour"
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0090D0]/12 px-3 py-1 text-[11px] font-semibold text-[#0090D0]">
                <Compass className="h-3.5 w-3.5" />
                {current.badge}
              </span>
              <button
                type="button"
                onClick={closeTour}
                aria-label="Close portal guide"
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#0090D0] to-[#17996A] text-white shadow-md">
                <Icon className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-[#0B0F14]">
                  {current.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {current.body}
                </p>
              </div>
            </div>

            {/* Step progress dots */}
            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
              <div className="flex items-center gap-1.5">
                {STEPS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to step ${idx + 1}`}
                    onClick={() => setStep(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === step
                        ? "w-6 bg-[#0090D0]"
                        : "w-2 bg-slate-300 hover:bg-slate-400"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeTour}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  Skip
                </button>
                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s + 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0090D0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#007BB3] cursor-pointer"
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={closeTour}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#17996A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#106E4D] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Enter Portal
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default FirstVisitGuideModal;
