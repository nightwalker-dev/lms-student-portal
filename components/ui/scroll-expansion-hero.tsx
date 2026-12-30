"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Image from "next/image";
import { motion } from "framer-motion";

export interface ScrollExpandMediaProps {
  mediaType?: "video" | "image";
  mediaSrc: string;
  posterSrc?: string;
  bgImageSrc: string;
  title?: string;
  date?: string;
  scrollToExpand?: string;
  textBlend?: boolean;
  lockPageScroll?: boolean;
  children?: ReactNode;
}

export function ScrollExpandMedia({
  mediaType = "video",
  mediaSrc,
  posterSrc,
  bgImageSrc,
  title,
  date,
  scrollToExpand,
  textBlend,
  lockPageScroll = false,
  children,
}: ScrollExpandMediaProps) {
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [showContent, setShowContent] = useState<boolean>(false);
  const [mediaFullyExpanded, setMediaFullyExpanded] = useState<boolean>(false);
  const [touchStartY, setTouchStartY] = useState<number>(0);
  const [isMobileState, setIsMobileState] = useState<boolean>(false);

  const sectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setScrollProgress(0);
    setShowContent(false);
    setMediaFullyExpanded(false);
  }, [mediaType]);

  useEffect(() => {
    if (!lockPageScroll) return;

    const handleWheel = (e: globalThis.WheelEvent) => {
      if (mediaFullyExpanded && e.deltaY < 0 && window.scrollY <= 5) {
        setMediaFullyExpanded(false);
        e.preventDefault();
      } else if (!mediaFullyExpanded) {
        e.preventDefault();
        const scrollDelta = e.deltaY * 0.0009;
        const newProgress = Math.min(
          Math.max(scrollProgress + scrollDelta, 0),
          1
        );
        setScrollProgress(newProgress);

        if (newProgress >= 1) {
          setMediaFullyExpanded(true);
          setShowContent(true);
        } else if (newProgress < 0.75) {
          setShowContent(false);
        }
      }
    };

    const handleTouchStart = (e: globalThis.TouchEvent) => {
      const first = e.touches[0];
      if (first) setTouchStartY(first.clientY);
    };

    const handleTouchMove = (e: globalThis.TouchEvent) => {
      const first = e.touches[0];
      if (!touchStartY || !first) return;

      const touchY = first.clientY;
      const deltaY = touchStartY - touchY;

      if (mediaFullyExpanded && deltaY < -20 && window.scrollY <= 5) {
        setMediaFullyExpanded(false);
        e.preventDefault();
      } else if (!mediaFullyExpanded) {
        e.preventDefault();
        const scrollFactor = deltaY < 0 ? 0.008 : 0.005;
        const scrollDelta = deltaY * scrollFactor;
        const newProgress = Math.min(
          Math.max(scrollProgress + scrollDelta, 0),
          1
        );
        setScrollProgress(newProgress);

        if (newProgress >= 1) {
          setMediaFullyExpanded(true);
          setShowContent(true);
        } else if (newProgress < 0.75) {
          setShowContent(false);
        }

        setTouchStartY(touchY);
      }
    };

    const handleTouchEnd = (): void => {
      setTouchStartY(0);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: false });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd);

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [lockPageScroll, scrollProgress, mediaFullyExpanded, touchStartY]);

  useEffect(() => {
    const checkIfMobile = (): void => {
      setIsMobileState(window.innerWidth < 768);
    };
    checkIfMobile();
    window.addEventListener("resize", checkIfMobile);
    return () => window.removeEventListener("resize", checkIfMobile);
  }, []);

  const mediaWidth = 320 + scrollProgress * (isMobileState ? 520 : 900);
  const mediaHeight = 260 + scrollProgress * (isMobileState ? 180 : 280);
  const textTranslateX = scrollProgress * (isMobileState ? 40 : 60);

  const firstWord = title ? title.split(" ")[0] : "";
  const restOfTitle = title ? title.split(" ").slice(1).join(" ") : "";

  return (
    <div
      ref={sectionRef}
      className="relative overflow-hidden rounded-3xl border border-white/15 transition-colors duration-500"
    >
      <section className="relative flex min-h-[420px] flex-col items-center justify-center py-8">
        <motion.div
          className="absolute inset-0 z-0 h-full w-full"
          initial={{ opacity: 0.9 }}
          animate={{ opacity: Math.max(0.25, 1 - scrollProgress * 0.75) }}
          transition={{ duration: 0.15 }}
        >
          <Image
            src={bgImageSrc}
            alt="Tech Titans Campus Showcase"
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[#0B0F14]/65" />
        </motion.div>

        <div className="relative z-10 flex w-full flex-col items-center px-4">
          <div
            className="relative overflow-hidden rounded-2xl border border-white/20 shadow-2xl transition-all duration-300"
            style={{
              width: `${mediaWidth}px`,
              height: `${mediaHeight}px`,
              maxWidth: "92%",
            }}
          >
            {mediaType === "video" ? (
              <video
                src={mediaSrc}
                poster={posterSrc}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                className="h-full w-full object-cover"
                controls={false}
                disablePictureInPicture
                disableRemotePlayback
              />
            ) : (
              <Image
                src={mediaSrc}
                alt={title || "Tech Titans Showcase"}
                fill
                sizes="90vw"
                className="object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14]/80 via-[#0B0F14]/25 to-transparent" />

            <div
              className={`absolute inset-0 flex flex-col items-center justify-center p-4 text-center ${
                textBlend ? "mix-blend-difference" : ""
              }`}
            >
              <motion.h3
                className="text-2xl font-bold tracking-tight text-white sm:text-4xl"
                style={{ transform: `translateX(-${textTranslateX}px)` }}
              >
                {firstWord}
              </motion.h3>
              <motion.p
                className="text-xl font-semibold text-[#7DD3FC] sm:text-3xl"
                style={{ transform: `translateX(${textTranslateX}px)` }}
              >
                {restOfTitle}
              </motion.p>
              {date && (
                <span className="mt-2 rounded-full bg-white/15 px-3 py-0.5 text-xs font-medium text-white backdrop-blur-md">
                  {date}
                </span>
              )}
            </div>
          </div>

          {/* Interactive Expansion Slider so users can scrub expansion smoothly without page scroll lock */}
          <div className="mt-4 flex items-center gap-3 rounded-full border border-white/20 bg-black/45 px-4 py-1.5 text-xs text-white backdrop-blur-md">
            <span>{scrollToExpand ?? "Expand Showcase"}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              aria-label="Expand showcase media"
              value={scrollProgress}
              onChange={(e) => {
                const v = Number(e.target.value);
                setScrollProgress(v);
                setShowContent(v > 0.45);
              }}
              className="w-28 accent-[#0090D0] cursor-pointer"
            />
          </div>

          {showContent && children && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 w-full max-w-3xl"
            >
              {children}
            </motion.div>
          )}
        </div>
      </section>
    </div>
  );
}

export default ScrollExpandMedia;
