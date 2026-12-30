"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { formatKarachiDateTime, sanitizeNextPath } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export function NotificationsInbox({
  initialItems,
}: {
  initialItems: NotificationItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const shown = items.filter((n) =>
    filter === "unread" ? !n.read_at : true
  );
  const unreadCount = items.filter((n) => !n.read_at).length;
  const readCount = items.length - unreadCount;

  async function markOne(id: string) {
    setErrorMsg(null);
    const prev = items;
    setItems((curr) =>
      curr.map((n) =>
        n.id === id ? { ...n, read_at: new Date().toISOString() } : n
      )
    );
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        setItems(prev);
        setErrorMsg("Could not mark notification read.");
      } else {
        router.refresh();
      }
    } catch {
      setItems(prev);
      setErrorMsg("Network error updating notification.");
    }
  }

  async function markAll() {
    setErrorMsg(null);
    const prev = items;
    const now = new Date().toISOString();
    setItems((curr) => curr.map((n) => ({ ...n, read_at: n.read_at ?? now })));
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      if (!res.ok) {
        setItems(prev);
        setErrorMsg("Could not mark all notifications as read.");
      } else {
        router.refresh();
      }
    } catch {
      setItems(prev);
      setErrorMsg("Network error updating notifications.");
    }
  }

  async function deleteOne(id: string) {
    setErrorMsg(null);
    const prev = items;
    setItems((curr) => curr.filter((n) => n.id !== id));
    window.dispatchEvent(new CustomEvent("ttsp:sound", { detail: "delete" }));
    try {
      const res = await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        setItems(prev);
        setErrorMsg("Could not delete notification.");
      } else {
        router.refresh();
      }
    } catch {
      setItems(prev);
      setErrorMsg("Network error deleting notification.");
    }
  }

  async function clearAllRead() {
    setErrorMsg(null);
    const prev = items;
    setItems((curr) => curr.filter((n) => !n.read_at));
    window.dispatchEvent(new CustomEvent("ttsp:sound", { detail: "delete" }));
    try {
      const res = await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearRead: true }),
      });
      if (!res.ok) {
        setItems(prev);
        setErrorMsg("Could not clear read notifications.");
      } else {
        router.refresh();
      }
    } catch {
      setItems(prev);
      setErrorMsg("Network error clearing notifications.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === "all"
                ? "bg-[#0090D0] text-white"
                : "text-slate-600"
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === "unread"
                ? "bg-[#0090D0] text-white"
                : "text-slate-600"
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0090D0] hover:bg-slate-50 cursor-pointer"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </button>
          )}
          {readCount > 0 && (
            <button
              type="button"
              data-sound="delete"
              onClick={clearAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear read ({readCount})
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {errorMsg}
        </p>
      )}

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Bell className="mx-auto h-7 w-7 text-[#0090D0]" />
          <p className="mt-3 text-sm font-semibold">You are all caught up</p>
          <p className="mt-1 text-xs text-slate-500">
            No {filter === "unread" ? "unread " : ""}notifications right now.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((n) => (
            <li
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 rounded-2xl border p-4 shadow-xs ${
                n.read_at
                  ? "border-slate-200/80 bg-white"
                  : "border-[#0090D0]/30 bg-[#0090D0]/5"
              }`}
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                    {n.type}
                  </span>
                  <span className="text-xs text-slate-400">
                    {formatKarachiDateTime(n.created_at)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0B0F14]">
                  {n.title}
                </p>
                {n.body && <p className="text-xs text-slate-600">{n.body}</p>}
                {n.link && (
                  <Link
                    href={sanitizeNextPath(n.link)}
                    className="inline-block pt-1 text-xs font-semibold text-[#0090D0] hover:underline"
                  >
                    Open →
                  </Link>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {!n.read_at && (
                  <button
                    type="button"
                    onClick={() => markOne(n.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Read
                  </button>
                )}
                <button
                  type="button"
                  data-sound="delete"
                  onClick={() => deleteOne(n.id)}
                  aria-label={`Delete notification ${n.title}`}
                  title="Delete notification"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
