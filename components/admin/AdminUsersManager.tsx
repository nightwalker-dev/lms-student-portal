"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import type { AppRole, UserStatus } from "@/lib/rbac/roles";
import { formatKarachiDate } from "@/lib/utils";

export interface AdminUserRow {
  id: string;
  student_code: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  role: AppRole;
  status: UserStatus;
  created_at: string;
  deleted_at: string | null;
}

interface AdminUsersManagerProps {
  currentUserId: string;
  currentUserRole: AppRole;
  initialUsers: AdminUserRow[];
}

export function AdminUsersManager({
  currentUserId,
  currentUserRole,
  initialUsers,
}: AdminUsersManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [showDeleted, setShowDeleted] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AppRole>("student");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const isSuperAdmin = currentUserRole === "super_admin";

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialUsers.filter((u) => {
      if (!showDeleted && u.deleted_at) return false;
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.student_code ?? "").toLowerCase().includes(q)
      );
    });
  }, [initialUsers, search, roleFilter, showDeleted]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role,
          phone: phone || null,
          city: city || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        user?: { student_code?: string; email?: string };
        error?: { message?: string };
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not create user.",
        });
        setCreating(false);
        return;
      }

      setFeedback({
        type: "ok",
        text: `User ${json.user?.email ?? email} created (${json.user?.student_code ?? "ID issued"}).`,
      });
      setFullName("");
      setEmail("");
      setPassword("");
      setPhone("");
      setCity("");
      setRole("student");
      setCreateOpen(false);
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Network error while creating user." });
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateAccess(
    targetId: string,
    payload: { role?: AppRole; status?: UserStatus; restore?: boolean }
  ) {
    setFeedback(null);
    setBusyId(targetId);
    try {
      const res = await fetch(`/api/admin/users/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Update failed.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: payload.restore
            ? "User restored and reactivated."
            : "User role/status updated and audit-logged.",
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error while updating user." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSoftDelete(target: AdminUserRow) {
    const confirmed = window.confirm(
      `Remove ${target.full_name || target.email} from active portal access?\n\nPer security policy, this soft-deletes the account, revokes sign-in immediately, and records an audit event (you can restore anytime).`
    );
    if (!confirmed) return;

    setFeedback(null);
    setBusyId(target.id);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Removed by Super Admin" }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not delete user.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: `${target.email} soft-deleted and sign-in revoked.`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error while deleting user." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === "err" ? "alert" : "status"}
          className={
            feedback.type === "ok"
              ? "flex items-center justify-between gap-3 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]"
              : "flex items-center justify-between gap-3 rounded-2xl border border-[#C53030]/25 bg-[#C53030]/8 px-4 py-3 text-sm text-[#C53030]"
          }
        >
          <div className="flex items-center gap-2">
            {feedback.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current/70 hover:text-current cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, TTP ID..."
              className="h-10 w-64 rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0B0F14] focus:border-[#0090D0] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-[#0090D0] focus:outline-none"
          >
            <option value="all">All Roles</option>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
          </select>

          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showDeleted}
              onChange={(e) => setShowDeleted(e.target.checked)}
              className="accent-[#0090D0]"
            />
            <span>Show deleted</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#007BB3] cursor-pointer"
        >
          <UserPlus className="h-4 w-4" strokeWidth={1.75} />
          <span>{createOpen ? "Close Form" : "Add New User"}</span>
        </button>
      </div>

      {/* Add User Form */}
      {createOpen && (
        <form
          onSubmit={handleCreateUser}
          className="rounded-3xl border border-[#0090D0]/25 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#0090D0]" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-[#0B0F14]">
                Create Portal User (Instant Active + Auto Student ID)
              </h2>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ayesha Khan"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@techtitans.pk"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Temporary Password (8+ chars, letters &amp; numbers)
              </label>
              <input
                type="text"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="e.g. TechTitans2026"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 font-mono text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AppRole)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
                {isSuperAdmin && <option value="super_admin">Super Admin</option>}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Phone (optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                City (optional)
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore / Karachi / Islamabad"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#17996A] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#106E4D] disabled:opacity-60 cursor-pointer"
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{creating ? "Creating..." : "Create User"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Users Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-5 py-3.5 font-medium">User</th>
                <th className="px-4 py-3.5 font-medium">ID</th>
                <th className="px-4 py-3.5 font-medium">Role</th>
                <th className="px-4 py-3.5 font-medium">Status</th>
                <th className="px-4 py-3.5 font-medium">Joined</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUserId;
                const isBusy = busyId === u.id;
                const lockedSuperAdmin =
                  u.role === "super_admin" && !isSuperAdmin;

                return (
                  <tr
                    key={u.id}
                    className={
                      u.deleted_at ? "bg-slate-50/70 opacity-70" : "hover:bg-slate-50/50"
                    }
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0B0F14]">
                        {u.full_name || "Unnamed User"}{" "}
                        {isSelf && (
                          <span className="ml-1 rounded-full bg-[#0090D0]/12 px-2 py-0.5 text-[10px] font-semibold text-[#0090D0]">
                            You
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {u.email}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-slate-700">
                      {u.student_code ?? "—"}
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Role for ${u.email}`}
                        disabled={isSelf || isBusy || lockedSuperAdmin || Boolean(u.deleted_at)}
                        value={u.role}
                        onChange={(e) =>
                          handleUpdateAccess(u.id, {
                            role: e.target.value as AppRole,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B0F14] disabled:opacity-60"
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                        {(isSuperAdmin || u.role === "super_admin") && (
                          <option value="super_admin">Super Admin</option>
                        )}
                      </select>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Status for ${u.email}`}
                        disabled={isSelf || isBusy || lockedSuperAdmin || Boolean(u.deleted_at)}
                        value={u.status}
                        onChange={(e) =>
                          handleUpdateAccess(u.id, {
                            status: e.target.value as UserStatus,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium capitalize text-[#0B0F14] disabled:opacity-60"
                      >
                        <option value="active">Active</option>
                        <option value="pending">Pending</option>
                        <option value="suspended">Suspended</option>
                        <option value="completed">Completed</option>
                        <option value="withdrawn">Withdrawn</option>
                      </select>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatKarachiDate(u.created_at)}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {isBusy ? (
                        <Loader2 className="ml-auto h-4 w-4 animate-spin text-[#0090D0]" />
                      ) : u.deleted_at ? (
                        !lockedSuperAdmin ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateAccess(u.id, { restore: true })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#17996A]/30 bg-[#17996A]/10 px-2.5 py-1.5 text-xs font-medium text-[#106E4D] hover:bg-[#17996A]/20 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Protected
                          </span>
                        )
                      ) : !isSelf && !lockedSuperAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleSoftDelete(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#C53030]/25 bg-[#C53030]/5 px-2.5 py-1.5 text-xs font-medium text-[#C53030] hover:bg-[#C53030]/15 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Protected</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    No users match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
