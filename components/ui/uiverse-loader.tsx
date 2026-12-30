"use client";

/**
 * Variant "minimal":
 * From Uiverse.io by anand_4957 - https://uiverse.io/anand_4957/moody-ladybug-99
 * MIT License, Copyright (c) anand_4957 (Anand Kotadiya)
 *
 * Variant "clouds":
 * From Uiverse.io by anand_4957 - https://uiverse.io/anand_4957/spotty-newt-52
 * MIT License, Copyright (c) anand_4957 (Anand Kotadiya), anand_4957 (Anand Kotadiya)
 */

import React from "react";

export interface UiverseLoaderProps {
  variant?: "minimal" | "clouds";
  label?: string;
  className?: string;
}

const LOADER_CSS = `
.uiv-spd-stage {
  position: relative;
  width: 100%;
  min-height: 220px;
  overflow: hidden;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.uiv-spd-stage.uiv-spd-clouds-bg {
  background: linear-gradient(135deg, #0b131e 0%, #10253a 60%, #106e4d 100%);
  color: #ffffff;
}
.uiv-spd-loader {
  position: absolute;
  top: 50%;
  left: 50%;
  margin-left: -50px;
  animation: uiv-speeder 0.4s linear infinite;
}
.uiv-spd-loader > span {
  height: 5px;
  width: 35px;
  background: var(--tt-accent, #0090d0);
  position: absolute;
  top: -19px;
  left: 60px;
  border-radius: 2px 10px 1px 0;
}
.uiv-spd-base span {
  position: absolute;
  width: 0;
  height: 0;
  border-top: 6px solid transparent;
  border-right: 100px solid currentColor;
  border-bottom: 6px solid transparent;
}
.uiv-spd-base span::before {
  content: "";
  height: 22px;
  width: 22px;
  border-radius: 50%;
  background: currentColor;
  position: absolute;
  right: -110px;
  top: -16px;
}
.uiv-spd-base span::after {
  content: "";
  position: absolute;
  width: 0;
  height: 0;
  border-top: 0 solid transparent;
  border-right: 55px solid currentColor;
  border-bottom: 16px solid transparent;
  top: -16px;
  right: -98px;
}
.uiv-spd-face {
  position: absolute;
  height: 12px;
  width: 20px;
  background: currentColor;
  border-radius: 20px 20px 0 0;
  transform: rotate(-40deg);
  right: -125px;
  top: -15px;
}
.uiv-spd-face::after {
  content: "";
  height: 12px;
  width: 12px;
  background: var(--tt-accent, #0090d0);
  right: 4px;
  top: 7px;
  position: absolute;
  transform: rotate(40deg);
  transform-origin: 50% 50%;
  border-radius: 0 0 2px 2px;
}
.uiv-spd-loader > span > span {
  width: 30px;
  height: 1px;
  background: currentColor;
  position: absolute;
}
.uiv-spd-loader > span > span:nth-child(1) {
  animation: uiv-fazer1 0.2s linear infinite;
}
.uiv-spd-loader > span > span:nth-child(2) {
  top: 3px;
  animation: uiv-fazer2 0.4s linear infinite;
}
.uiv-spd-loader > span > span:nth-child(3) {
  top: 1px;
  animation: uiv-fazer3 0.4s linear infinite;
  animation-delay: -1s;
}
.uiv-spd-loader > span > span:nth-child(4) {
  top: 4px;
  animation: uiv-fazer4 1s linear infinite;
  animation-delay: -1s;
}
.uiv-spd-longfazers {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.uiv-spd-longfazers span {
  position: absolute;
  height: 2px;
  width: 20%;
  background: currentColor;
  opacity: 0.45;
}
.uiv-spd-longfazers span:nth-child(1) {
  top: 20%;
  animation: uiv-lf 0.6s linear infinite;
  animation-delay: -5s;
}
.uiv-spd-longfazers span:nth-child(2) {
  top: 40%;
  animation: uiv-lf2 0.8s linear infinite;
  animation-delay: -1s;
}
.uiv-spd-longfazers span:nth-child(3) {
  top: 60%;
  animation: uiv-lf3 0.6s linear infinite;
}
.uiv-spd-longfazers span:nth-child(4) {
  top: 80%;
  animation: uiv-lf4 0.5s linear infinite;
  animation-delay: -3s;
}
.uiv-spd-clouds {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.uiv-spd-cloud {
  position: absolute;
  background: #ffffff;
  border-radius: 50%;
  opacity: 0.22;
  animation: uiv-moveClouds linear infinite;
}
.uiv-spd-cloud::before,
.uiv-spd-cloud::after {
  content: "";
  position: absolute;
  background: #ffffff;
  border-radius: 50%;
}
.uiv-spd-cloud::before {
  width: 60%;
  height: 60%;
  top: -30%;
  left: 10%;
}
.uiv-spd-cloud::after {
  width: 40%;
  height: 40%;
  top: -20%;
  left: 50%;
}
.uiv-spd-c1 { width: 100px; height: 55px; top: 16%; left: 110%; animation-duration: 2.6s; }
.uiv-spd-c2 { width: 145px; height: 74px; top: 36%; left: 125%; animation-duration: 3.4s; }
.uiv-spd-c3 { width: 82px; height: 48px; top: 22%; left: 140%; animation-duration: 4.1s; }
.uiv-spd-c4 { width: 105px; height: 70px; top: 72%; left: 105%; animation-duration: 3.1s; }
.uiv-spd-c5 { width: 160px; height: 50px; top: 82%; left: 130%; animation-duration: 2.4s; }

@keyframes uiv-fazer1 { 0% { left: 0; } 100% { left: -80px; opacity: 0; } }
@keyframes uiv-fazer2 { 0% { left: 0; } 100% { left: -100px; opacity: 0; } }
@keyframes uiv-fazer3 { 0% { left: 0; } 100% { left: -50px; opacity: 0; } }
@keyframes uiv-fazer4 { 0% { left: 0; } 100% { left: -150px; opacity: 0; } }
@keyframes uiv-lf { 0% { left: 140%; } 100% { left: -120%; opacity: 0; } }
@keyframes uiv-lf2 { 0% { left: 140%; } 100% { left: -120%; opacity: 0; } }
@keyframes uiv-lf3 { 0% { left: 140%; } 100% { left: -90%; opacity: 0; } }
@keyframes uiv-lf4 { 0% { left: 140%; } 100% { left: -90%; opacity: 0; } }
@keyframes uiv-moveClouds { 0% { transform: translateX(0); } 100% { transform: translateX(-1600px); } }
@keyframes uiv-speeder {
  0% { transform: translate(2px, 1px) rotate(0deg); }
  20% { transform: translate(-2px, 0px) rotate(1deg); }
  40% { transform: translate(1px, -1px) rotate(1deg); }
  60% { transform: translate(-1px, 1px) rotate(0deg); }
  80% { transform: translate(-2px, -1px) rotate(1deg); }
  100% { transform: translate(1px, -2px) rotate(-1deg); }
}
`;

export function UiverseLoader({
  variant = "clouds",
  label = "Loading Tech Titans Workspace...",
  className = "",
}: UiverseLoaderProps) {
  return (
    <>
      <style>{LOADER_CSS}</style>
      <div
        role="status"
        aria-label={label}
        className={`uiv-spd-stage ${
          variant === "clouds" ? "uiv-spd-clouds-bg" : "text-current"
        } ${className}`}
      >
        {variant === "clouds" && (
          <div className="uiv-spd-clouds" aria-hidden="true">
            <div className="uiv-spd-cloud uiv-spd-c1" />
            <div className="uiv-spd-cloud uiv-spd-c2" />
            <div className="uiv-spd-cloud uiv-spd-c3" />
            <div className="uiv-spd-cloud uiv-spd-c4" />
            <div className="uiv-spd-cloud uiv-spd-c5" />
          </div>
        )}

        <div className="uiv-spd-loader" aria-hidden="true">
          <span>
            <span />
            <span />
            <span />
            <span />
          </span>
          <div className="uiv-spd-base">
            <span />
            <div className="uiv-spd-face" />
          </div>
        </div>

        <div className="uiv-spd-longfazers" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>

        {label && (
          <p className="absolute bottom-4 inset-x-0 text-center text-xs font-semibold tracking-wide opacity-80">
            {label}
          </p>
        )}
      </div>
    </>
  );
}

export default UiverseLoader;
