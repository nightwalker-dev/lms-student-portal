"use client";

/**
 * Pattern "matrix":
 * From Uiverse.io by whoisyourdeadie - https://uiverse.io/whoisyourdeadie/foolish-rabbit-13
 * MIT License, Copyright (c) whoisyourdeadie (daria)
 *
 * Pattern "geometric":
 * From Uiverse.io by vikas7754 - https://uiverse.io/vikas7754/grumpy-owl-55
 * MIT License, Copyright (c) vikas7754 (Vikas)
 *
 * Pattern "cyber-rain":
 * From Uiverse.io by SelfMadeSystem - https://uiverse.io/SelfMadeSystem/quiet-snail-9
 * MIT License, Copyright (c) SelfMadeSystem (SelfMadeSystem)
 *
 * Pattern "stripes":
 * From Uiverse.io by catraco - https://uiverse.io/catraco/serious-panther-43
 * MIT License, Copyright (c) catraco (Catraco)
 */

import React from "react";

export type PortalPatternKind =
  | "none"
  | "matrix"
  | "cyber-rain"
  | "geometric"
  | "stripes";

const PATTERNS_CSS = `
/* 1. Matrix digital rain (whoisyourdeadie/foolish-rabbit-13) */
.uiv-pat-matrix {
  position: relative;
  width: 100%;
  height: 100%;
  background: #030806;
  display: flex;
  overflow: hidden;
}
.uiv-pat-matrix-group {
  position: relative;
  width: 1000px;
  height: 100%;
  flex-shrink: 0;
}
.uiv-pat-matrix-col {
  position: absolute;
  top: -100%;
  width: 20px;
  height: 100%;
  font-size: 15px;
  line-height: 18px;
  font-weight: 700;
  animation: uiv-matrix-fall 3.6s linear infinite;
  white-space: nowrap;
}
.uiv-pat-matrix-col::before {
  content: "アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789TECHTITANS";
  position: absolute;
  top: 0;
  left: 0;
  background: linear-gradient(
    to bottom,
    #ffffff 0%,
    #34d399 15%,
    #17996a 45%,
    #106e4d 75%,
    transparent 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  writing-mode: vertical-lr;
  letter-spacing: 1px;
}
@keyframes uiv-matrix-fall {
  0% { transform: translateY(-10%); opacity: 0.95; }
  100% { transform: translateY(200%); opacity: 0; }
}

/* 2. Cyber Starfall Stream (SelfMadeSystem/quiet-snail-9) */
.uiv-pat-cyber {
  position: relative;
  width: 100%;
  height: 100%;
  --c: var(--tt-accent, #0090d0);
  background-color: #050911;
  background-image:
    radial-gradient(4px 100px at 0px 235px, var(--c), #0000),
    radial-gradient(4px 100px at 300px 235px, var(--c), #0000),
    radial-gradient(1.5px 1.5px at 150px 117.5px, var(--c) 100%, #0000 150%),
    radial-gradient(4px 100px at 0px 252px, var(--c), #0000),
    radial-gradient(4px 100px at 300px 252px, var(--c), #0000),
    radial-gradient(1.5px 1.5px at 150px 126px, var(--c) 100%, #0000 150%),
    radial-gradient(4px 100px at 0px 150px, var(--c), #0000),
    radial-gradient(4px 100px at 300px 150px, var(--c), #0000),
    radial-gradient(1.5px 1.5px at 150px 75px, var(--c) 100%, #0000 150%),
    radial-gradient(4px 100px at 0px 204px, var(--c), #0000),
    radial-gradient(4px 100px at 300px 204px, var(--c), #0000),
    radial-gradient(1.5px 1.5px at 150px 102px, var(--c) 100%, #0000 150%);
  background-size:
    300px 235px, 300px 235px, 300px 235px,
    300px 252px, 300px 252px, 300px 252px,
    300px 150px, 300px 150px, 300px 150px,
    300px 204px, 300px 204px, 300px 204px;
  animation: uiv-cyber-hi 95s linear infinite;
}
.uiv-pat-cyber::after {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
    ellipse 1.5px 2px at 1.5px 50%,
    #0000 0,
    #0000 90%,
    #000 100%
  );
  background-size: 25px 8px;
}
@keyframes uiv-cyber-hi {
  0% {
    background-position:
      0px 220px, 3px 220px, 151.5px 337.5px,
      25px 24px, 28px 24px, 176.5px 150px,
      50px 16px, 53px 16px, 201.5px 91px,
      100px 19px, 103px 19px, 251.5px 121px;
  }
  100% {
    background-position:
      0px 3800px, 3px 3800px, 151.5px 3917.5px,
      25px 5632px, 28px 5632px, 176.5px 5758px,
      50px 3416px, 53px 3416px, 201.5px 3491px,
      100px 3119px, 103px 3119px, 251.5px 3221px;
  }
}

/* 3. Geometric Conic Mosaic (vikas7754/grumpy-owl-55) */
.uiv-pat-geometric {
  width: 100%;
  height: 100%;
  --sz: 15px;
  --c0: #090d14;
  --c1: var(--tt-accent, #0090d0);
  --ts: 50% / calc(var(--sz) * 8) calc(var(--sz) * 16);
  overflow: hidden;
  --dot: var(--c1) 0 calc(var(--sz) * 0.78), #fff0 calc(calc(var(--sz) * 0.78) + 1px) 100%;
  --dot2:
    radial-gradient(circle at 90% 0%, var(--dot)) var(--ts),
    radial-gradient(circle at 65% 0%, var(--dot)) var(--ts),
    radial-gradient(circle at 40% 0%, var(--dot)) var(--ts),
    radial-gradient(circle at 15% 0%, var(--dot)) var(--ts);
  --cg1: conic-gradient(from -90deg at 5% 51%, var(--c0) 0 90deg, #fff0 0 100%) var(--ts);
  --cg2: conic-gradient(from -90deg at 25% 50%, var(--c1) 0 90deg, #fff0 0 100%) var(--ts);
  --cg3: conic-gradient(from -90deg at 30% 38.5%, var(--c0) 0 90deg, #fff0 0 100%) var(--ts);
  --cg4: conic-gradient(from -90deg at 50% 37.5%, var(--c1) 0 90deg, #fff0 0 100%) var(--ts);
  background:
    var(--dot2),
    radial-gradient(circle at 90% 100%, var(--dot)) var(--ts),
    radial-gradient(circle at 65% 100%, var(--dot)) var(--ts),
    radial-gradient(circle at 40% 100%, var(--dot)) var(--ts),
    radial-gradient(circle at 15% 100%, var(--dot)) var(--ts),
    var(--cg1), var(--cg2), var(--cg3), var(--cg4),
    linear-gradient(-45deg, #fff0 0 32.25%, #000 77.5%) var(--ts),
    repeating-linear-gradient(90deg, var(--c0) 0 5%, var(--c1) 0 25%) var(--ts);
}

/* 4. Diagonal Kinetic Stripes (catraco/serious-panther-43) */
.uiv-pat-stripes {
  width: 100%;
  height: 100%;
  background-image: repeating-linear-gradient(
    -45deg,
    var(--tt-accent, #0090d0) 0,
    transparent 30px,
    #17996a 30px,
    transparent 60px,
    var(--tt-accent, #0090d0) 120px,
    transparent 240px
  );
  background-color: #0b131e;
}
`;

const MATRIX_COLS = Array.from({ length: 28 }, (_, idx) => ({
  left: idx * 36,
  delay: -((idx * 0.43) % 3.8).toFixed(2),
  duration: (2.6 + ((idx * 0.37) % 1.9)).toFixed(2),
}));

export function UiversePatternLayer({
  pattern,
  opacity = 0.22,
}: {
  pattern: PortalPatternKind;
  opacity?: number;
}) {
  if (pattern === "none") return null;

  return (
    <>
      <style>{PATTERNS_CSS}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{ opacity }}
      >
        {pattern === "matrix" && (
          <div className="uiv-pat-matrix">
            {[0, 1].map((g) => (
              <div key={g} className="uiv-pat-matrix-group">
                {MATRIX_COLS.map((c, idx) => (
                  <div
                    key={idx}
                    className="uiv-pat-matrix-col"
                    style={{
                      left: `${c.left}px`,
                      animationDelay: `${c.delay}s`,
                      animationDuration: `${c.duration}s`,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
        {pattern === "cyber-rain" && <div className="uiv-pat-cyber" />}
        {pattern === "geometric" && <div className="uiv-pat-geometric" />}
        {pattern === "stripes" && <div className="uiv-pat-stripes" />}
      </div>
    </>
  );
}

export default UiversePatternLayer;
