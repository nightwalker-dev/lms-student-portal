import { cn } from "@/lib/utils";

interface TechTitansLogoProps {
  variant?: "light" | "dark";
  showTagline?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function TechTitansLogo({
  variant = "dark",
  className,
  size = "md",
}: TechTitansLogoProps) {
  const sizeClass =
    size === "sm"
      ? "text-sm px-2.5 py-1"
      : size === "lg"
        ? "text-lg px-4 py-1.5"
        : "text-base px-3 py-1";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full font-bold tracking-tight select-none",
        variant === "light"
          ? "bg-white/95 text-slate-900 shadow-xs border border-white/40"
          : "bg-slate-900 text-white border border-slate-800",
        sizeClass,
        className
      )}
    >
      <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" aria-hidden="true" />
      <span>LMS Portal</span>
    </div>
  );
}
