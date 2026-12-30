"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { ArrowUpToLine } from "lucide-react";

/**
 * Multi-container scroll detector + circular progress ring "Back to Top" capsule.
 * Never overlaps the left sidebar; reliably scrolls window, documentElement, body,
 * and any active scrollable portal container all the way back to top: 0.
 */
export function GlobalScrollControls() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  const [showTop, setShowTop] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  const measureScroll = useCallback(() => {
    if (typeof window === "undefined") return;
    const se = document.scrollingElement || document.documentElement;
    const y = Math.max(
      window.scrollY || 0,
      window.pageYOffset || 0,
      se?.scrollTop || 0,
      document.documentElement?.scrollTop || 0,
      document.body?.scrollTop || 0
    );
    const maxScroll = Math.max(
      1,
      (se?.scrollHeight || document.documentElement.scrollHeight || 1) -
        window.innerHeight
    );
    const pct = Math.min(100, Math.max(0, Math.round((y / maxScroll) * 100)));
    setScrollPct(pct);
    const nearBottom = maxScroll > 60 && y >= maxScroll - 32;
    setShowTop(y > 120 || nearBottom);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", measureScroll, { passive: true });
    document.addEventListener("scroll", measureScroll, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", measureScroll, { passive: true });
    measureScroll();
    return () => {
      window.removeEventListener("scroll", measureScroll);
      document.removeEventListener("scroll", measureScroll, { capture: true });
      window.removeEventListener("resize", measureScroll);
    };
  }, [measureScroll]);

  function scrollAllWayUp() {
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    window.dispatchEvent(new CustomEvent("ttsp:sound", { detail: "scrollTop" }));

    try {
      window.scrollTo({ top: 0, left: 0, behavior });
      document.scrollingElement?.scrollTo({ top: 0, left: 0, behavior });
      document.documentElement.scrollTo({ top: 0, left: 0, behavior });
      document.body.scrollTo({ top: 0, left: 0, behavior });
    } catch {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }

    // Also reset any inner scrollable main container if present
    document
      .querySelectorAll<HTMLElement>(".tt-portal-board, [data-scroll-root]")
      .forEach((el) => {
        if (el.scrollTop > 0) {
          el.scrollTo({ top: 0, behavior });
        }
      });
  }

  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (scrollPct / 100) * circumference;

  return (
    <>
      {!reduce && (
        <motion.div
          aria-hidden="true"
          style={{
            scaleX,
            background: "linear-gradient(90deg, var(--tt-accent), #17996A)",
          }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[3px] origin-left"
        />
      )}

      <AnimatePresence>
        {showTop && (
          <motion.button
            type="button"
            data-sound="scrollTop"
            initial={{ opacity: 0, y: 14, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            whileHover={reduce ? undefined : { y: -2, scale: 1.04 }}
            whileTap={reduce ? undefined : { scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={scrollAllWayUp}
            aria-label={`Scroll back to top of page (${scrollPct}% scrolled)`}
            title="Scroll all the way back to top"
            className="fixed bottom-38 right-4 z-[60] inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 py-1.5 pl-1.5 pr-3.5 text-xs font-semibold text-[#0B0F14] shadow-[0_12px_28px_-8px_rgba(11,15,20,0.25)] backdrop-blur-xl transition-colors hover:border-[#0090D0] hover:text-[#0090D0] lg:bottom-24 lg:right-6 cursor-pointer"
          >
            <span className="relative grid h-8 w-8 place-items-center">
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                aria-hidden="true"
                className="-rotate-90"
              >
                <circle
                  cx="16"
                  cy="16"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  strokeWidth="2.5"
                />
                <circle
                  cx="16"
                  cy="16"
                  r={radius}
                  fill="none"
                  stroke="var(--tt-accent, #0090D0)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <ArrowUpToLine
                className="absolute h-3.5 w-3.5 text-[#0090D0]"
                strokeWidth={2.2}
              />
            </span>
            <span className="tracking-tight">Top</span>
            <span className="font-mono text-[10px] text-slate-400">
              {scrollPct}%
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * Viewport scroll reveal wrapper for cards & sections.
 */
export function ScrollReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.34,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
