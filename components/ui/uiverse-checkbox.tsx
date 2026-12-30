"use client";

/**
 * Variant "flip":
 * From Uiverse.io by Praashoo7 - https://uiverse.io/Praashoo7/white-seahorse-98
 * MIT License, Copyright (c) Praashoo7 (Prashant)
 *
 * Variant "neumorphic":
 * From Uiverse.io by shreyasm-dev - https://uiverse.io/shreyasm-dev/bright-rat-5
 * MIT License, Copyright (c) shreyasm-dev
 */

import React from "react";
import { cn } from "@/lib/utils";

export interface UiverseCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  variant?: "flip" | "neumorphic";
  label?: string;
  className?: string;
  ariaLabel?: string;
}

const CHECKBOX_CSS = `
.uiv-cb-wrap {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  position: relative;
  cursor: pointer;
  font-size: 14px;
  user-select: none;
}
.uiv-cb-wrap input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

/* Variant 1: 3D Flip Circle (Praashoo7/white-seahorse-98) */
.uiv-cb-flip {
  position: relative;
  height: 26px;
  width: 26px;
  background-color: rgba(148, 163, 184, 0.35);
  border-radius: 50%;
  transition: 0.4s cubic-bezier(0.22, 1, 0.36, 1);
  flex-shrink: 0;
}
.uiv-cb-flip:hover {
  box-shadow: inset 8px 8px 10px rgba(0, 0, 0, 0.14),
              inset -8px -8px 10px rgba(255, 255, 255, 0.5);
}
.uiv-cb-wrap input:checked ~ .uiv-cb-flip {
  box-shadow: 0 4px 12px color-mix(in srgb, var(--tt-accent, #17996a) 35%, transparent);
  background-color: var(--tt-accent, #17996a);
  transform: rotateX(360deg);
}
.uiv-cb-flip::after {
  content: "";
  position: absolute;
  display: none;
  left: 10px;
  top: 6px;
  width: 6px;
  height: 11px;
  border: solid #ffffff;
  border-width: 0 2.5px 2.5px 0;
  transform: rotate(45deg);
}
.uiv-cb-wrap input:checked ~ .uiv-cb-flip::after {
  display: block;
}

/* Variant 2: Soft Neumorphic Circle (shreyasm-dev/bright-rat-5) */
.uiv-cb-neu {
  position: relative;
  height: 24px;
  width: 24px;
  border-radius: 100%;
  background: var(--tt-surface, #e8e8e8);
  box-shadow: 3px 3px 6px rgba(15, 23, 42, 0.16),
              -2px -2px 5px rgba(255, 255, 255, 0.65);
  transition-duration: 0.35s;
  flex-shrink: 0;
}
html.dark .uiv-cb-neu {
  background: #17212e;
  box-shadow: 3px 3px 6px rgba(0, 0, 0, 0.55),
              -2px -2px 5px rgba(255, 255, 255, 0.05);
}
.uiv-cb-wrap input:checked ~ .uiv-cb-neu {
  box-shadow: inset 3px 3px 5px rgba(15, 23, 42, 0.22),
              inset -2px -2px 5px rgba(255, 255, 255, 0.5);
}
html.dark .uiv-cb-wrap input:checked ~ .uiv-cb-neu {
  box-shadow: inset 3px 3px 6px rgba(0, 0, 0, 0.65),
              inset -2px -2px 4px rgba(255, 255, 255, 0.06);
}
.uiv-cb-neu::after {
  content: "";
  position: absolute;
  opacity: 0;
  left: 9px;
  top: 5px;
  width: 6px;
  height: 11px;
  border: solid var(--tt-accent, #0090d0);
  border-width: 0 2.5px 2.5px 0;
  transform: rotate(45deg);
  transition: opacity 0.2s ease;
}
.uiv-cb-wrap input:checked ~ .uiv-cb-neu::after {
  opacity: 1;
}
`;

export function UiverseCheckbox({
  checked,
  onChange,
  variant = "flip",
  label,
  className,
  ariaLabel,
}: UiverseCheckboxProps) {
  return (
    <>
      <style>{CHECKBOX_CSS}</style>
      <label className={cn("uiv-cb-wrap", className)}>
        <input
          type="checkbox"
          checked={checked}
          aria-label={ariaLabel ?? label}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          className={variant === "neumorphic" ? "uiv-cb-neu" : "uiv-cb-flip"}
          aria-hidden="true"
        />
        {label && <span className="text-xs font-medium">{label}</span>}
      </label>
    </>
  );
}

export default UiverseCheckbox;
