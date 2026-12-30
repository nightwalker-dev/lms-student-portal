"use client";

import { useEffect, useState } from "react";
import { readCachedPreferences } from "@/lib/preferences";
import { UiverseLoader } from "@/components/ui/uiverse-loader";
import { UiverseSkeletonCard } from "@/components/ui/uiverse-skeleton-card";

export default function AppSectionLoading() {
  const [variant, setVariant] = useState<"clouds" | "minimal">("clouds");

  useEffect(() => {
    const prefs = readCachedPreferences();
    if (prefs.loaderStyle) setVariant(prefs.loaderStyle);
  }, []);

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-5xl flex-col items-center justify-center gap-6 p-6">
      <UiverseLoader
        variant={variant}
        label="Loading Tech Titans Command Deck..."
        className="w-full"
      />
      <div className="hidden sm:flex items-center justify-center gap-5 opacity-85">
        <UiverseSkeletonCard />
        <UiverseSkeletonCard />
        <UiverseSkeletonCard />
      </div>
    </div>
  );
}
