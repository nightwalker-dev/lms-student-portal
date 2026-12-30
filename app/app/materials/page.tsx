import {
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Link2,
  Presentation,
  ScrollText,
} from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatKarachiDate } from "@/lib/utils";
import { PortalShell } from "@/components/layout/PortalShell";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";

function formatSize(bytes: number): string {
  if (bytes <= 0) return "External Resource";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function MaterialsPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const { data: rows } = await supabase
    .from("materials")
    .select(
      "id, title, kind, mime, size_bytes, storage_path, external_url, created_at, courses(title)"
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(80);

  const items = await Promise.all(
    (rows ?? []).map(async (m) => {
      let url: string | null = m.external_url ?? null;
      const isExternal = Boolean(m.external_url);
      if (!url && m.storage_path) {
        const { data: signed } = await supabase.storage
          .from("materials")
          .createSignedUrl(m.storage_path, 300);
        url = signed?.signedUrl ?? null;
      }
      const course = Array.isArray(m.courses) ? m.courses[0] : m.courses;
      return {
        id: m.id,
        title: m.title,
        kind: m.kind,
        size_bytes: m.size_bytes,
        course_title: course?.title ?? "General",
        created_at: m.created_at,
        isExternal,
        url,
      };
    })
  );

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/materials"
      title="Materials & Google Drive Library"
      subtitle="PowerPoint presentations (PPT/PPTX), PDFs, and Google Drive folders shared by Tech Titans instructors."
    >
      {items.length === 0 ? (
        <EmptyStateCard
          icon={ScrollText}
          badge="Private Storage & Google Drive"
          title="No course materials uploaded yet"
          description="PDFs, PowerPoint decks, and Google Drive links published by instructors or administrators will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      item.kind === "drive"
                        ? "bg-[#17996A]/12 text-[#106E4D]"
                        : "bg-[#0090D0]/10 text-[#0090D0]"
                    }`}
                  >
                    {item.kind === "drive" ? (
                      <HardDrive className="h-5 w-5" strokeWidth={1.75} />
                    ) : item.kind === "link" ? (
                      <Link2 className="h-5 w-5" strokeWidth={1.75} />
                    ) : item.kind === "slides" ? (
                      <Presentation className="h-5 w-5" strokeWidth={1.75} />
                    ) : (
                      <FileText className="h-5 w-5" strokeWidth={1.75} />
                    )}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      item.kind === "drive"
                        ? "bg-[#17996A]/12 text-[#106E4D]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.kind === "drive" ? "Google Drive" : item.kind}
                  </span>
                </div>
                <h2 className="mt-3.5 text-base font-semibold text-[#0B0F14]">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {item.course_title} · {formatSize(item.size_bytes)} ·{" "}
                  {formatKarachiDate(item.created_at)}
                </p>
              </div>

              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-4 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition ${
                    item.isExternal
                      ? "bg-[#17996A] hover:bg-[#106E4D]"
                      : "bg-[#0090D0] hover:bg-[#007BB3]"
                  }`}
                >
                  {item.isExternal ? (
                    <>
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>
                        {item.kind === "drive"
                          ? "Open Google Drive"
                          : "Open Resource Link"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>Download / View File</span>
                    </>
                  )}
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
