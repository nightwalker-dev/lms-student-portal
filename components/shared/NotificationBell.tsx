"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { formatKarachiDateTime } from "@/lib/utils";

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        notifications?: NotificationRow[];
        unreadCount?: number;
      };
      setItems(json.notifications ?? []);
      setUnread(json.unreadCount ?? 0);
    } catch {
      // Ignore transient network errors
    }
  }

  useEffect(() => {
    load();
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    setUnread(0);
    setItems((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))
    );
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          load();
        }}
        aria-label={
          unread > 0 ? `Notifications (${unread} unread)` : "Notifications"
        }
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
      >
        <Bell className="h-4 w-4" strokeWidth={1.75} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C53030] px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(92vw,340px)] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-semibold text-[#0B0F14]">
              Notifications
            </h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0090D0] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
            {items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No notifications yet. You&apos;re all caught up!
              </p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl p-2.5 text-xs ${
                    n.read_at
                      ? "bg-slate-50 text-slate-600"
                      : "bg-[#0090D0]/8 text-[#0B0F14]"
                  }`}
                >
                  <p className="font-semibold">{n.title}</p>
                  {n.body && <p className="mt-0.5 text-slate-600">{n.body}</p>}
                  <p className="mt-1 text-[10px] text-slate-400">
                    {formatKarachiDateTime(n.created_at)}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-2.5 text-center">
            <Link
              href="/app/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#0090D0] hover:underline"
            >
              Open Notification Center
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
