"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  HardDrive,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Presentation,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  WEB_COURSE_IMAGE_GALLERY,
  getCourseMedia,
} from "@/lib/course-media";

export interface CourseItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration_weeks: number | null;
  status: string;
  image_url?: string | null;
}

export interface AdminMaterialItem {
  id: string;
  title: string;
  kind: string;
  size_bytes: number;
  external_url: string | null;
  course_id: string | null;
  course_title: string;
  created_at: string;
}

export function CourseMaterialManager({
  courses: initialCourses,
  initialMaterials = [],
}: {
  courses: CourseItem[];
  initialMaterials?: AdminMaterialItem[];
}) {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseItem[]>(initialCourses);
  const [materials, setMaterials] =
    useState<AdminMaterialItem[]>(initialMaterials);

  // Create course form
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseWeeks, setCourseWeeks] = useState("");
  const [courseImageUrl, setCourseImageUrl] = useState("");
  const [showGallery, setShowGallery] = useState(false);
  const [webSearchQuery, setWebSearchQuery] = useState("");
  const [webSearching, setWebSearching] = useState(false);
  const [galleryResults, setGalleryResults] = useState<
    Array<{ label: string; url: string }>
  >([...WEB_COURSE_IMAGE_GALLERY]);
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Inline edit course modal/panel
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editWeeks, setEditWeeks] = useState("");
  const [editStatus, setEditStatus] = useState<"draft" | "active" | "archived">(
    "active"
  );
  const [editImageUrl, setEditImageUrl] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Material upload / link form
  const [materialTab, setMaterialTab] = useState<"upload" | "drive">("upload");
  const [matTitle, setMatTitle] = useState("");
  const [matCourseId, setMatCourseId] = useState(initialCourses[0]?.id ?? "");
  const [matFile, setMatFile] = useState<File | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  // Inline edit material
  const [editingMatId, setEditingMatId] = useState<string | null>(null);
  const [editMatTitle, setEditMatTitle] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function searchWebImages() {
    setWebSearching(true);
    try {
      const res = await fetch(
        `/api/images/search?q=${encodeURIComponent(webSearchQuery.trim())}`
      );
      const json = (await res.json()) as {
        images?: Array<{ label: string; url: string }>;
      };
      if (res.ok && json.images && json.images.length > 0) {
        setGalleryResults(json.images);
      }
    } catch {
      // Keep existing gallery on offline error
    } finally {
      setWebSearching(false);
    }
  }

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setCreatingCourse(true);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle,
          description: courseDesc || null,
          duration_weeks: courseWeeks ? Number(courseWeeks) : null,
          status: "active",
          image_url: courseImageUrl.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        course?: CourseItem;
        error?: { message?: string };
      };
      if (!res.ok || !json.course) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not create course.",
        });
      } else {
        setCourses((prev) => [...prev, json.course!]);
        setFeedback({
          type: "ok",
          text: `Course "${json.course.title}" saved to database.`,
        });
        setCourseTitle("");
        setCourseDesc("");
        setCourseWeeks("");
        setCourseImageUrl("");
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error creating course." });
    } finally {
      setCreatingCourse(false);
    }
  }

  function startEditCourse(c: CourseItem) {
    setEditingCourse(c);
    setEditTitle(c.title);
    setEditDesc(c.description ?? "");
    setEditWeeks(c.duration_weeks ? String(c.duration_weeks) : "");
    setEditStatus(
      (c.status as "draft" | "active" | "archived") || "active"
    );
    setEditImageUrl(c.image_url ?? "");
  }

  async function handleSaveCourseEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCourse) return;
    setSavingEdit(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingCourse.id,
          title: editTitle.trim(),
          description: editDesc.trim() || null,
          duration_weeks: editWeeks ? Number(editWeeks) : null,
          status: editStatus,
          image_url: editImageUrl.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        course?: CourseItem;
        error?: { message?: string };
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not update course.",
        });
      } else {
        setCourses((prev) =>
          prev.map((item) =>
            item.id === editingCourse.id
              ? {
                  ...item,
                  title: editTitle.trim(),
                  description: editDesc.trim() || null,
                  duration_weeks: editWeeks ? Number(editWeeks) : null,
                  status: editStatus,
                  image_url: editImageUrl.trim() || null,
                }
              : item
          )
        );
        setEditingCourse(null);
        setFeedback({
          type: "ok",
          text: "Course updated in database.",
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error updating course." });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteCourse(c: CourseItem) {
    const prev = courses;
    setCourses((list) => list.filter((x) => x.id !== c.id));
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: c.id }),
      });
      if (!res.ok) {
        setCourses(prev);
        setFeedback({ type: "err", text: "Could not delete course." });
      } else {
        setFeedback({
          type: "ok",
          text: `Course "${c.title}" deleted from portal & database.`,
        });
        router.refresh();
      }
    } catch {
      setCourses(prev);
      setFeedback({ type: "err", text: "Network error deleting course." });
    }
  }

  async function handleUploadMaterial(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (materialTab === "drive") {
      if (!driveUrl.trim().startsWith("https://")) {
        setFeedback({
          type: "err",
          text: "Please enter a valid https:// Google Drive or PDF link.",
        });
        return;
      }
      setUploading(true);
      try {
        const res = await fetch("/api/materials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: matTitle.trim(),
            course_id: matCourseId || null,
            external_url: driveUrl.trim(),
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          material?: {
            id: string;
            title: string;
            kind: string;
            external_url: string;
          };
          error?: { message?: string };
        };
        if (!res.ok || !json.material) {
          setFeedback({
            type: "err",
            text: json.error?.message ?? "Could not save resource link.",
          });
        } else {
          const cTitle =
            courses.find((c) => c.id === matCourseId)?.title ?? "General";
          setMaterials((prev) => [
            {
              id: json.material!.id,
              title: json.material!.title,
              kind: json.material!.kind,
              size_bytes: 0,
              external_url: json.material!.external_url,
              course_id: matCourseId || null,
              course_title: cTitle,
              created_at: new Date().toISOString(),
            },
            ...prev,
          ]);
          setFeedback({
            type: "ok",
            text: `Resource link "${matTitle}" published to the Materials Library.`,
          });
          setMatTitle("");
          setDriveUrl("");
          router.refresh();
        }
      } catch {
        setFeedback({ type: "err", text: "Network error saving link." });
      } finally {
        setUploading(false);
      }
      return;
    }

    if (!matFile) {
      setFeedback({
        type: "err",
        text: "Please select a PDF, PowerPoint, or document file.",
      });
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("title", matTitle);
      if (matCourseId) fd.append("course_id", matCourseId);
      fd.append("file", matFile);

      const res = await fetch("/api/materials", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        material?: {
          id: string;
          title: string;
          kind: string;
          size_bytes: number;
        };
        error?: { message?: string };
      };
      if (!res.ok || !json.material) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Upload failed.",
        });
      } else {
        const cTitle =
          courses.find((c) => c.id === matCourseId)?.title ?? "General";
        setMaterials((prev) => [
          {
            id: json.material!.id,
            title: json.material!.title,
            kind: json.material!.kind,
            size_bytes: json.material!.size_bytes,
            external_url: null,
            course_id: matCourseId || null,
            course_title: cTitle,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setFeedback({
          type: "ok",
          text: `Material "${matTitle}" uploaded to private storage.`,
        });
        setMatTitle("");
        setMatFile(null);
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error uploading file." });
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveMaterialRename(id: string) {
    if (!editMatTitle.trim()) return;
    const prev = materials;
    setMaterials((list) =>
      list.map((m) =>
        m.id === id ? { ...m, title: editMatTitle.trim() } : m
      )
    );
    setEditingMatId(null);
    try {
      const res = await fetch("/api/materials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, title: editMatTitle.trim() }),
      });
      if (!res.ok) {
        setMaterials(prev);
        setFeedback({ type: "err", text: "Could not rename material." });
      } else {
        setFeedback({ type: "ok", text: "Material updated in database." });
        router.refresh();
      }
    } catch {
      setMaterials(prev);
    }
  }

  async function handleDeleteMaterial(m: AdminMaterialItem) {
    const prev = materials;
    setMaterials((list) => list.filter((x) => x.id !== m.id));
    try {
      const res = await fetch("/api/materials", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: m.id }),
      });
      if (!res.ok) {
        setMaterials(prev);
        setFeedback({ type: "err", text: "Could not delete material." });
      } else {
        setFeedback({
          type: "ok",
          text: `Material "${m.title}" deleted from database & storage.`,
        });
        router.refresh();
      }
    } catch {
      setMaterials(prev);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={
            feedback.type === "ok"
              ? "flex items-center gap-2 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]"
              : "flex items-center gap-2 rounded-2xl border border-[#C53030]/25 bg-[#C53030]/8 px-4 py-3 text-sm text-[#C53030]"
          }
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Create New Course + Web Image Picker */}
        <form
          onSubmit={handleCreateCourse}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-[#0090D0]" />
              <h2 className="text-base font-semibold text-[#0B0F14]">
                Add New Course &amp; Cover Image
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowGallery((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F7F7F7] px-3 py-1.5 text-xs font-semibold text-[#0090D0] hover:bg-slate-100 cursor-pointer"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {showGallery ? "Hide Web Gallery" : "Browse Web Images"}
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Course Title
            </label>
            <input
              type="text"
              required
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="e.g. Cloud Security Engineering"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Description
              </label>
              <input
                type="text"
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
                placeholder="Short syllabus summary"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Duration (weeks)
              </label>
              <input
                type="number"
                min={1}
                max={104}
                value={courseWeeks}
                onChange={(e) => setCourseWeeks(e.target.value)}
                placeholder="12"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Cover Image (https:// URL, 3D Campus Render, or Search Web Below)
            </label>
            <input
              type="text"
              value={courseImageUrl}
              onChange={(e) => setCourseImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/... or /campus/innovation-campus-3d.jpg"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          {showGallery && (
            <div className="rounded-2xl border border-slate-200 bg-[#F7F7F7] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  3D Renders &amp; Live Web Image Search
                </p>
                <div className="flex items-center gap-1.5">
                  <input
                    type="search"
                    value={webSearchQuery}
                    onChange={(e) => setWebSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void searchWebImages();
                      }
                    }}
                    placeholder="Search web (e.g. cybersecurity, campus)..."
                    className="h-8 w-48 rounded-lg border border-slate-300 bg-white px-2.5 text-xs focus:border-[#0090D0] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={webSearching}
                    onClick={() => void searchWebImages()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0090D0] px-2.5 text-[11px] font-semibold text-white hover:bg-[#007BB3] cursor-pointer"
                  >
                    {webSearching ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Search className="h-3 w-3" />
                    )}
                    Fetch
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 max-h-48 overflow-y-auto pr-0.5">
                {galleryResults.map((img) => {
                  const selected = courseImageUrl === img.url;
                  return (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setCourseImageUrl(img.url)}
                      className={`group relative h-16 overflow-hidden rounded-xl border-2 text-left cursor-pointer ${
                        selected ? "border-[#0090D0]" : "border-transparent"
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt={img.label}
                        fill
                        unoptimized={!img.url.startsWith("/")}
                        sizes="120px"
                        className="object-cover transition group-hover:scale-105"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-white truncate">
                        {img.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={creatingCourse}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
          >
            {creatingCourse && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Create Course</span>
          </button>
        </form>

        {/* Upload PDF/PowerPoint OR Add Google Drive Link */}
        <form
          onSubmit={handleUploadMaterial}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {materialTab === "drive" ? (
                <HardDrive className="h-5 w-5 text-[#0090D0]" />
              ) : (
                <Presentation className="h-5 w-5 text-[#17996A]" />
              )}
              <h2 className="text-base font-semibold text-[#0B0F14]">
                Publish Course Material
              </h2>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMaterialTab("upload")}
                className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                  materialTab === "upload"
                    ? "bg-white text-[#0B0F14] shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Upload PDF / Slides
              </button>
              <button
                type="button"
                onClick={() => setMaterialTab("drive")}
                className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                  materialTab === "drive"
                    ? "bg-white text-[#0090D0] shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Google Drive / Link
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Material Title
              </label>
              <input
                type="text"
                required
                value={matTitle}
                onChange={(e) => setMatTitle(e.target.value)}
                placeholder={
                  materialTab === "drive"
                    ? "e.g. Week 3 Google Drive Lab Folder"
                    : "e.g. Week 1 — Network Defense Slides (PDF/PPTX)"
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Target Course
              </label>
              <select
                value={matCourseId}
                onChange={(e) => setMatCourseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {materialTab === "upload" ? (
            <div>
              <label className="block text-xs font-medium text-slate-700">
                File (PDF, PPT, PPTX, DOCX, XLSX, PNG, JPG, MP4 — max 50 MB)
              </label>
              <input
                type="file"
                required
                accept=".ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.mp4"
                onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full rounded-xl border border-dashed border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0090D0]/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#0090D0]"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Google Drive / External PDF URL (must start with https://)
              </label>
              <input
                type="url"
                required
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#17996A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#106E4D] disabled:opacity-60 cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : materialTab === "drive" ? (
              <Link2 className="h-4 w-4" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>
              {uploading
                ? "Publishing..."
                : materialTab === "drive"
                  ? "Publish Google Drive / Link"
                  : "Upload to Private Library"}
            </span>
          </button>
        </form>
      </div>

      {/* Inline Course Editor Panel */}
      {editingCourse && (
        <form
          onSubmit={handleSaveCourseEdit}
          className="rounded-3xl border-2 border-[#0090D0]/40 bg-white p-6 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#0B0F14]">
              Edit Course: {editingCourse.title}
            </h3>
            <button
              type="button"
              onClick={() => setEditingCourse(null)}
              className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Course Title
              </label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Duration (weeks)
              </label>
              <input
                type="number"
                min={1}
                max={104}
                value={editWeeks}
                onChange={(e) => setEditWeeks(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Status
              </label>
              <select
                value={editStatus}
                onChange={(e) =>
                  setEditStatus(
                    e.target.value as "draft" | "active" | "archived"
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Syllabus / Description
            </label>
            <textarea
              rows={2}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Cover Image URL (https:// or pick below)
            </label>
            <input
              type="url"
              value={editImageUrl}
              onChange={(e) => setEditImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
            />
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {WEB_COURSE_IMAGE_GALLERY.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setEditImageUrl(img.url)}
                  className={`relative h-14 overflow-hidden rounded-xl border-2 cursor-pointer ${
                    editImageUrl === img.url
                      ? "border-[#0090D0]"
                      : "border-transparent"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.label}
                    fill
                    sizes="110px"
                    className="object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-black/65 px-1 py-0.5 text-[9px] text-white truncate">
                    {img.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingCourse(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0090D0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#007BB3] cursor-pointer"
            >
              {savingEdit ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Changes to Database
            </button>
          </div>
        </form>
      )}

      {/* Existing Courses Table with Edit & Delete */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0B0F14]">
            All Courses ({courses.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-6 py-3.5 font-medium">Program</th>
                <th className="px-6 py-3.5 font-medium">Duration</th>
                <th className="px-6 py-3.5 font-medium">Status</th>
                <th className="px-6 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((c) => {
                const media = getCourseMedia(c.slug, c.title, c.image_url);
                const isUnsplash = media.imageUrl.includes(
                  "images.unsplash.com"
                );
                return (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="relative h-12 w-18 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                          <Image
                            src={media.imageUrl}
                            alt={media.alt}
                            fill
                            unoptimized={!isUnsplash}
                            sizes="72px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-[#0B0F14]">
                            {c.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {c.description ?? "Awaiting syllabus & description"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {c.duration_weeks ? `${c.duration_weeks} weeks` : "TBD"}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#17996A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#106E4D]">
                        {c.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditCourse(c)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0090D0] hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(c)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#C53030]/20 px-2.5 py-1.5 text-xs font-semibold text-[#C53030] hover:bg-[#C53030]/8 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Published Materials Table with Inline Rename & Delete */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="text-sm font-semibold text-[#0B0F14]">
            Published PDFs, Slides &amp; Google Drive Links ({materials.length})
          </h3>
        </div>
        {materials.length === 0 ? (
          <p className="px-6 py-8 text-center text-xs text-slate-500">
            No materials uploaded yet. Upload a PDF/PowerPoint or add a Google
            Drive link above.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {materials.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0090D0]/10 text-[#0090D0]">
                    {m.kind === "drive" ? (
                      <HardDrive className="h-4 w-4" />
                    ) : m.kind === "slides" ? (
                      <Presentation className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    {editingMatId === m.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editMatTitle}
                          onChange={(e) => setEditMatTitle(e.target.value)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveMaterialRename(m.id)}
                          className="rounded-lg bg-[#0090D0] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMatId(null)}
                          className="text-xs text-slate-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="truncate text-sm font-semibold text-[#0B0F14]">
                        {m.title}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      {m.course_title} ·{" "}
                      {m.kind === "drive" ? "Google Drive" : m.kind}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMatId(m.id);
                      setEditMatTitle(m.title);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0090D0] hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMaterial(m)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#C53030]/20 px-2.5 py-1.5 text-xs font-semibold text-[#C53030] hover:bg-[#C53030]/8 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
