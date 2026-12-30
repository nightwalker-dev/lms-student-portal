import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FolderOpen,
  ListChecks,
} from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import { getCourseMedia } from "@/lib/course-media";
import { PortalShell } from "@/components/layout/PortalShell";

export default async function StudentCoursesPage() {
  const profile = await requireActiveProfile([
    "student",
    "teacher",
    "admin",
    "super_admin",
  ]);
  const supabase = await createServerSupabase();

  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, slug, description, duration_weeks, status, image_url")
    .is("deleted_at", null)
    .order("title", { ascending: true });

  const list = courses ?? [];

  return (
    <PortalShell
      profile={profile}
      area="student"
      activePath="/app/courses"
      title="Tech Titans Programs"
      subtitle="Official Tech Titans Pakistan courses. Descriptions, durations, and syllabi appear once published by academic administration."
    >
      {/* Visual Hero Banner & Quick Actions */}
      <div className="mb-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0090D0]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#0090D0]">
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                {list.length} Official Programs
              </span>
              <h2 className="mt-3 text-xl font-semibold tracking-tight text-[#0B0F14] sm:text-2xl">
                Structured Career Tracks &amp; Learning Roadmap
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Explore your enrolled Tech Titans programs, access course PDFs
                and Google Drive resources, and track every milestone in your
                interactive Learning Plan.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/app/plan"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0090D0] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#007BB3]"
              >
                <ListChecks className="h-4 w-4" strokeWidth={1.75} />
                Open Learning Plan
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
              <Link
                href="/app/materials"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F7F7F7] px-4 py-2.5 text-xs font-semibold text-[#0B0F14] transition hover:bg-slate-100"
              >
                <FolderOpen className="h-4 w-4 text-[#17996A]" strokeWidth={1.75} />
                PDFs &amp; Drive Library
              </Link>
              <Link
                href="/app/schedule"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F7F7F7] px-4 py-2.5 text-xs font-semibold text-[#0B0F14] transition hover:bg-slate-100"
              >
                <Calendar className="h-4 w-4 text-[#0090D0]" strokeWidth={1.75} />
                Schedule &amp; Quizzes
              </Link>
            </div>
          </div>

          <div className="relative min-h-[190px] lg:col-span-5">
            <Image
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80"
              alt="Tech Titans Pakistan learners collaborating on technology projects"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
              priority
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-tr from-[#0B0F14]/70 via-[#0B0F14]/25 to-transparent"
            />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium backdrop-blur-md border border-white/20">
                Connecting Pakistan Tech
              </span>
              <span className="font-mono text-[11px] text-white/85">
                PKT · Live Cohorts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Course Cards Grid with Distinct Course Imagery */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {list.map((course) => {
          const media = getCourseMedia(
            course.slug,
            course.title,
            course.image_url
          );
          const isUnsplash = media.imageUrl.includes("images.unsplash.com");
          return (
            <article
              key={course.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              {/* Course Cover Image */}
              <div className="relative h-44 w-full overflow-hidden bg-[#0B0F14]">
                <Image
                  src={media.imageUrl}
                  alt={media.alt}
                  fill
                  unoptimized={!isUnsplash}
                  sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0F14]/75 via-[#0B0F14]/20 to-transparent"
                />
                <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                  <span className="rounded-full bg-[#0B0F14]/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-md border border-white/15">
                    {media.category}
                  </span>
                </div>
                <div className="absolute right-3.5 top-3.5">
                  <span className="rounded-full bg-[#17996A] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-xs">
                    {course.status}
                  </span>
                </div>
                <div className="absolute bottom-3 left-3.5 right-3.5">
                  <h3 className="text-lg font-semibold leading-snug text-white drop-shadow-xs">
                    {course.title}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <p className="text-xs leading-relaxed text-slate-600">
                  {course.description ??
                    "Syllabus and course overview pending owner upload (flagged in TODO_OWNER.md)."}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-[#0090D0]" strokeWidth={1.75} />
                    {course.duration_weeks
                      ? `${course.duration_weeks} weeks`
                      : "Duration TBD"}
                  </span>

                  <div className="flex items-center gap-3">
                    <Link
                      href="/app/materials"
                      className="text-[11px] font-semibold text-[#106E4D] hover:underline"
                    >
                      Materials
                    </Link>
                    <Link
                      href="/app/plan"
                      className="text-[11px] font-semibold text-[#0090D0] hover:underline"
                    >
                      Plan →
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </PortalShell>
  );
}
