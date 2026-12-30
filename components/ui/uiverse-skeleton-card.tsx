"use client";

/**
 * From Uiverse.io by github-bishwajeet - https://uiverse.io/github-bishwajeet/tricky-dolphin-77
 * MIT License, Copyright (c) github-bishwajeet (Bishwajeet)
 */

import React from "react";

export function UiverseSkeletonCard({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`h-[190px] w-[190px] rounded-[44px] p-6 shadow-md animate-pulse ${className}`}
      style={{
        background:
          "linear-gradient(145deg, var(--tt-accent, #0090d0), #106e4d)",
      }}
    >
      <div className="flex items-start gap-3">
        <span className="inline-block h-[45px] w-[45px] shrink-0 rounded-[14px] bg-white/90" />
        <div className="mt-1 flex-1 space-y-2">
          <span className="block h-5 w-full rounded-[6px] bg-white/90" />
          <span className="block h-2.5 w-1/2 rounded-[3px] bg-white/80" />
        </div>
      </div>
      <div className="mt-5 h-10 w-full rounded-[12px] bg-white/90" />
      <div className="mt-2.5 h-4 w-3/4 rounded-[6px] bg-white/80" />
    </div>
  );
}

export default UiverseSkeletonCard;
