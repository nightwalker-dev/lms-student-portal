"use client";

import { useEffect, useState } from "react";
import { readCachedPreferences } from "@/lib/preferences";
import { UiverseLoader } from "@/components/ui/uiverse-loader";

export default function RootLoading() {
  const [variant, setVariant] = useState<"clouds" | "minimal">("clouds");

  useEffect(() => {
    const prefs = readCachedPreferences();
    if (prefs.loaderStyle) setVariant(prefs.loaderStyle);
  }, []);

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <UiverseLoader
          variant={variant}
          label="Synchronizing Tech Titans Workspace..."
        />
      </div>
    </div>
  );
}
