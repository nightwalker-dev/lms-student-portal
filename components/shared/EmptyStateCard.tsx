import type { LucideIcon } from "lucide-react";

interface EmptyStateCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  badge?: string;
}

export function EmptyStateCard({
  icon: Icon,
  title,
  description,
  badge,
}: EmptyStateCardProps) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300/90 bg-white p-10 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0090D0]/10 text-[#0090D0]">
        <Icon className="h-6 w-6" strokeWidth={1.75} />
      </div>
      {badge && (
        <span className="mt-4 inline-block rounded-full bg-[#17996A]/10 px-3 py-0.5 text-[11px] font-semibold text-[#106E4D]">
          {badge}
        </span>
      )}
      <h2 className="mt-3 text-lg font-semibold text-[#0B0F14]">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
        {description}
      </p>
    </div>
  );
}
