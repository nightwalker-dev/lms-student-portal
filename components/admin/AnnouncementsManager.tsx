"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Loader2,
  Megaphone,
  Pencil,
  Pin,
  Trash2,
} from "lucide-react";
import { formatKarachiDateTime } from "@/lib/utils";

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  publish_at: string;
}

export function AnnouncementsManager({
  initialItems,
}: {
  initialItems: AnnouncementItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<AnnouncementItem[]>(initialItems);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, pinned }),
      });
      const json = (await res.json()) as {
        announcement?: AnnouncementItem;
      };
      if (res.ok) {
        if (json.announcement) {
          setItems((prev) => [json.announcement!, ...prev]);
        }
        setTitle("");
        setBody("");
        setPinned(false);
        setMsg(
          "Announcement published and delivered to every active user's Notification Bell!"
        );
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePin(a: AnnouncementItem) {
    const prev = items;
    setItems((list) =>
      list.map((x) => (x.id === a.id ? { ...x, pinned: !x.pinned } : x))
    );
    const res = await fetch("/api/admin/announcements", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: a.id, pinned: !a.pinned }),
    });
    if (!res.ok) setItems(prev);
    else router.refresh();
  }

  async function handleSaveEdit(id: string) {
    if (!editTitle.trim() || !editBody.trim()) return;
    const prev = items;
    setItems((list) =>
      list.map((x) =>
        x.id === id
          ? { ...x, title: editTitle.trim(), body: editBody.trim() }
          : x
      )
    );
    setEditingId(null);
    const res = await fetch("/api/admin/announcements", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        title: editTitle.trim(),
        body: editBody.trim(),
      }),
    });
    if (!res.ok) setItems(prev);
    else {
      setMsg("Announcement updated in database.");
      router.refresh();
    }
  }

  async function handleDelete(a: AnnouncementItem) {
    const prev = items;
    setItems((list) => list.filter((x) => x.id !== a.id));
    const res = await fetch("/api/admin/announcements", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: a.id }),
    });
    if (!res.ok) setItems(prev);
    else {
      setMsg(`Announcement "${a.title}" deleted from database.`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#17996A]/25 bg-[#17996A]/8 px-4 py-3 text-sm text-[#106E4D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      <form
        onSubmit={handlePublish}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#0090D0]" />
          <h2 className="text-base font-semibold">
            Publish Portal Announcement &amp; Bell Alert
          </h2>
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Announcement title (e.g. Orientation Session Schedule)"
          className="w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-sm"
        />

        <textarea
          rows={3}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write the full announcement..."
          className="w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-sm"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="accent-[#0090D0]"
            />
            Pin to top of student dashboards
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            <span>Publish &amp; Notify All Users</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {items.map((a) => (
          <article
            key={a.id}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            {editingId === a.id ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                />
                <textarea
                  rows={2}
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(a.id)}
                    className="rounded-xl bg-[#0090D0] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">{a.title}</h3>
                    {a.pinned && (
                      <span className="rounded-full bg-[#0090D0]/12 px-2.5 py-0.5 text-xs font-semibold text-[#0090D0]">
                        Pinned
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePin(a)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Pin className="h-3 w-3" />
                      {a.pinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(a.id);
                        setEditTitle(a.title);
                        setEditBody(a.body);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0090D0] hover:bg-slate-100 cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(a)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#C53030]/20 px-2.5 py-1 text-xs font-semibold text-[#C53030] hover:bg-[#C53030]/8 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-600">{a.body}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {formatKarachiDateTime(a.publish_at)}
                </p>
              </>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
