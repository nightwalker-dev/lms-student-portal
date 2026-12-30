"use client";

/**
 * From Uiverse.io by Satwinder04 - https://uiverse.io/Satwinder04/ancient-sloth-30
 * MIT License, Copyright (c) Satwinder04 (Satwinder Singh)
 */

import React, { useId } from "react";
import { cn } from "@/lib/utils";

export interface UiverseInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  wrapperClassName?: string;
}

const INPUT_CSS = `
.uiv-sloth-wrap {
  position: relative;
  padding-top: 16px;
}
.uiv-sloth-field {
  display: block;
  width: 100%;
  padding: 10px 4px;
  font-size: 14px;
  border: none !important;
  border-bottom: 2px solid rgba(148, 163, 184, 0.45) !important;
  outline: none !important;
  background-color: transparent !important;
  color: inherit;
  border-radius: 0 !important;
}
.uiv-sloth-label {
  position: absolute;
  top: 26px;
  left: 4px;
  font-size: 14px;
  color: rgba(100, 116, 139, 0);
  pointer-events: none;
  transition: all 0.26s ease;
}
.uiv-sloth-highlight {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 2px;
  width: 0;
  background-color: var(--tt-accent, #0090d0);
  transition: width 0.28s ease;
}
.uiv-sloth-field:focus + .uiv-sloth-label,
.uiv-sloth-field:not(:placeholder-shown) + .uiv-sloth-label {
  top: 0px;
  font-size: 11px;
  font-weight: 600;
  color: var(--tt-accent, #0090d0);
}
.uiv-sloth-field:focus + .uiv-sloth-label + .uiv-sloth-highlight {
  width: 100%;
}
`;

export function UiverseInput({
  label,
  id,
  className,
  wrapperClassName,
  placeholder,
  ...props
}: UiverseInputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <>
      <style>{INPUT_CSS}</style>
      <div className={cn("uiv-sloth-wrap", wrapperClassName)}>
        <input
          id={fieldId}
          placeholder={placeholder ?? label}
          className={cn("uiv-sloth-field", className)}
          {...props}
        />
        <label htmlFor={fieldId} className="uiv-sloth-label">
          {label}
        </label>
        <span className="uiv-sloth-highlight" aria-hidden="true" />
      </div>
    </>
  );
}

export default UiverseInput;
