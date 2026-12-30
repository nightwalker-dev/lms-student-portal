import type { Metadata, Viewport } from "next";
import { PreferencesSync } from "@/components/providers/PreferencesSync";
import { GlobalSoundEffects } from "@/components/providers/GlobalSoundEffects";
import { GlobalScrollControls } from "@/components/shared/ScrollEnhancements";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Tech Titans Student Portal — Connecting Pakistan Tech",
    template: "%s · Tech Titans Student Portal",
  },
  description:
    "Official learning portal of Tech Titans Pakistan. Access courses, schedules, attendance, materials, assignments, grades, and verified certificates.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F7F7" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0E13" },
  ],
};

// Synchronous pre-paint script to eliminate dark/light/accent flicker across page transitions
const THEME_INIT_SCRIPT = `(function(){try{var r=document.documentElement,s=localStorage.getItem("ttsp_preferences_v1");if(!s){r.classList.add("tt-glass","tt-ambient");r.dataset.bgpattern="none";return;}var p=JSON.parse(s);var d=p.theme==="dark"||(p.theme==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";r.classList.toggle("tt-high-contrast",!!p.highContrast);r.classList.toggle("tt-reading-mode",!!p.readingMode);r.classList.toggle("tt-reduce-motion",!!p.reducedMotion);r.classList.toggle("tt-glass",p.glassEffect!==false);r.classList.toggle("tt-ambient",p.ambientMotion!==false);if(p.density)r.dataset.density=p.density;if(p.fontSize)r.dataset.fontsize=p.fontSize;r.dataset.bgpattern=p.bgPattern||"none";if(p.accent&&/^#[0-9a-fA-F]{6}$/.test(p.accent)){r.style.setProperty("--tt-accent",p.accent);r.style.setProperty("--tt-blue",p.accent);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Outfit:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-full antialiased overflow-x-hidden">
        <PreferencesSync />
        <GlobalSoundEffects />
        <GlobalScrollControls />
        {children}
      </body>
    </html>
  );
}
