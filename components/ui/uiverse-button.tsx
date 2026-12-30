"use client";

/**
 * From Uiverse.io by cssbuttons-io - https://uiverse.io/cssbuttons-io/weak-firefox-5
 * MIT License, Copyright (c) cssbuttons-io (cssbuttons.io)
 */

import React from "react";
import { cn } from "@/lib/utils";

export interface UiverseButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: React.ReactNode;
}

const BUTTON_CSS = `
.uiv-ff5-btn {
  font-size: 14px;
  padding: 0.78em 2em;
  font-weight: 600;
  background: #17202b;
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.12);
  position: relative;
  overflow: hidden;
  border-radius: 0.75em;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: transform 0.18s ease, box-shadow 0.2s ease;
}
.uiv-ff5-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.uiv-ff5-btn .uiv-ff5-gradient {
  position: absolute;
  width: 100%;
  height: 100%;
  left: 0;
  top: 0;
  border-radius: 0.75em;
  margin-top: -0.25em;
  pointer-events: none;
  background-image: linear-gradient(
    rgba(0, 0, 0, 0),
    rgba(0, 0, 0, 0),
    rgba(0, 0, 0, 0.3)
  );
}
.uiv-ff5-btn .uiv-ff5-label {
  position: relative;
  top: -1px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.uiv-ff5-btn .uiv-ff5-transition {
  transition-timing-function: cubic-bezier(0, 0, 0.2, 1);
  transition-duration: 500ms;
  background-color: color-mix(in srgb, var(--tt-accent, #10b981) 72%, transparent);
  border-radius: 9999px;
  width: 0;
  height: 0;
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 1;
}
.uiv-ff5-btn:not(:disabled):hover .uiv-ff5-transition {
  width: 18em;
  height: 18em;
}
.uiv-ff5-btn:not(:disabled):active {
  transform: scale(0.97);
}
`;

export function UiverseButton({
  label,
  children,
  className,
  ...props
}: UiverseButtonProps) {
  return (
    <>
      <style>{BUTTON_CSS}</style>
      <button className={cn("uiv-ff5-btn", className)} {...props}>
        <span className="uiv-ff5-transition" aria-hidden="true" />
        <span className="uiv-ff5-gradient" aria-hidden="true" />
        <span className="uiv-ff5-label">{label ?? children}</span>
      </button>
    </>
  );
}

export default UiverseButton;
