"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import type { UserProfile } from "@/lib/rbac/roles";
import {
  PROFILE_AVATAR_OPTIONS,
  resolveProfileAvatar,
} from "@/lib/avatars";
import { formatKarachiDate } from "@/lib/utils";

export function ProfileAccountEditor({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [city, setCity] = useState(profile.city || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [avatarPath, setAvatarPath] = useState<string | null>(
    resolveProfileAvatar(profile.avatar_path)
  );
  const [saving, setSaving] = useState(false);

  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone: phone || null,
          city: city || null,
          bio: bio || null,
          avatar_path: avatarPath,
        }),
      });
      if (res.ok) {
        setFeedback({
          type: "ok",
          text: "Profile & 3D avatar saved and synchronized across the portal.",
        });
        router.refresh();
      } else {
        const j = (await res.json()) as { error?: { message?: string } };
        setFeedback({
          type: "err",
          text: j.error?.message ?? "Could not update profile.",
        });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error saving profile." });
    } finally {
      setSaving(false);
    }
  }

  async function quickSelectAvatar(src: string | null) {
    setAvatarPath(src);
    setFeedback(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar_path: src }),
      });
      if (res.ok) {
        window.dispatchEvent(
          new CustomEvent("ttsp:sound", { detail: "success" })
        );
        setFeedback({
          type: "ok",
          text: "3D Profile Avatar applied across sidebar and header!",
        });
        router.refresh();
      }
    } catch {
      // Handled on explicit Save Profile if offline
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (newPw !== confirmPw) {
      setFeedback({ type: "err", text: "New passwords do not match." });
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_password: newPw }),
      });
      const j = (await res.json()) as { error?: { message?: string } };
      if (res.ok) {
        setFeedback({
          type: "ok",
          text: "Password updated and recorded in audit trail.",
        });
        setNewPw("");
        setConfirmPw("");
      } else {
        setFeedback({
          type: "err",
          text: j.error?.message ?? "Password update failed.",
        });
      }
    } finally {
      setPwBusy(false);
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

      {/* 3D Profile Avatar Studio */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0090D0]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0090D0]">
              <Sparkles className="h-3 w-3" />
              3D Identity Studio
            </span>
            <h2 className="mt-1.5 text-lg font-semibold text-[#0B0F14]">
              Choose Your Profile Icon &amp; 3D Specialist Avatar
            </h2>
            <p className="text-xs text-slate-500">
              Click any custom 3D rendered specialist avatar to apply it
              instantly across your unified sidebar, header, and profile.
            </p>
          </div>
          {avatarPath && (
            <button
              type="button"
              onClick={() => quickSelectAvatar(null)}
              className="rounded-xl border border-slate-200 bg-[#F7F7F7] px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Use Monogram Initials
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PROFILE_AVATAR_OPTIONS.map((opt) => {
            const selected = avatarPath === opt.src;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => quickSelectAvatar(opt.src)}
                className={`group relative flex flex-col items-center rounded-2xl border p-3 text-center transition cursor-pointer ${
                  selected
                    ? "border-[#0090D0] bg-[#0090D0]/8 ring-2 ring-[#0090D0]/30"
                    : "border-slate-200/80 bg-[#F7F7F7] hover:-translate-y-0.5 hover:border-[#0090D0]/40"
                }`}
              >
                <div className="relative h-16 w-16 overflow-hidden rounded-2xl shadow-sm">
                  <Image
                    src={opt.src}
                    alt={opt.label}
                    fill
                    sizes="64px"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="mt-2.5 line-clamp-1 text-xs font-semibold text-[#0B0F14]">
                  {opt.label.replace(" (3D)", "")}
                </p>
                <span className="mt-0.5 text-[10px] text-slate-500">
                  {opt.roleTag}
                </span>
                {selected && (
                  <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-[#17996A] text-white shadow-xs">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Edit Profile */}
        <form
          onSubmit={saveProfile}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs space-y-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-5">
            {avatarPath ? (
              <div className="relative h-16 w-16 overflow-hidden rounded-2xl ring-2 ring-[#0090D0]/30 shadow-sm">
                <Image
                  src={avatarPath}
                  alt={fullName || "Avatar"}
                  fill
                  sizes="64px"
                  unoptimized={avatarPath.startsWith("https://")}
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0090D0]/10 text-[#0090D0]">
                <User className="h-7 w-7" strokeWidth={1.75} />
              </div>
            )}
            <div>
              <h2 className="text-lg font-semibold text-[#0B0F14]">
                {fullName || "Tech Titans Member"}
              </h2>
              <p className="text-xs text-slate-500">
                {profile.email} · Joined {formatKarachiDate(profile.created_at)}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="rounded-full bg-[#0090D0]/12 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#0090D0]">
                  {profile.student_code ?? "ID Pending"}
                </span>
                <span className="rounded-full bg-[#17996A]/12 px-2.5 py-0.5 text-xs font-semibold capitalize text-[#106E4D]">
                  {profile.role.replace("_", " ")} · {profile.status}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              Full Name
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Email (Locked to Auth Identity)
              <input
                type="email"
                readOnly
                value={profile.email}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 font-mono text-xs text-slate-600"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Phone
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              City
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore / Karachi / Islamabad"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
              Bio
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Short academic or professional bio..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save Profile</span>
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={changePassword}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs space-y-4 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#17996A]" />
            <h2 className="text-base font-semibold text-[#0B0F14]">
              Change Password
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Set or update your direct email sign-in password (minimum 8
            characters with letters and numbers).
          </p>

          <label className="block text-xs font-medium text-slate-700">
            New Password
            <div className="relative mt-1">
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={8}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="8+ chars, letters & numbers"
                className="w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer"
              >
                {showPw ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Confirm New Password
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={8}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Re-enter new password"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2.5 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={pwBusy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#17996A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#106E4D] disabled:opacity-60 cursor-pointer"
          >
            {pwBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Update Password</span>
          </button>

          <div className="flex items-start gap-2 rounded-2xl border border-[#17996A]/20 bg-[#17996A]/5 p-3.5 text-xs text-slate-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#17996A]" />
            <span>
              Your permanent ID ({profile.student_code ?? "TTP-YY-NNNN"}) is
              immutable at the PostgreSQL trigger layer.
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
