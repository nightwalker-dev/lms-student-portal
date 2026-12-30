"use client";

import { useState, type FormEvent } from "react";
import { Plus, Loader2 } from "lucide-react";
import {
  AgentPlan,
  type PlanStatus,
  type PlanSubtask,
  type PlanTask,
} from "@/components/ui/agent-plan";

export interface RawStudentTask {
  id: string;
  title: string;
  tag: string;
  priority: "low" | "med" | "high";
  status: "todo" | "progress" | "review" | "done";
  due_at: string | null;
}

interface LearningPlanBoardProps {
  initialStudentTasks: RawStudentTask[];
  courseOptions: string[];
}

function dbStatusToPlan(status: RawStudentTask["status"]): PlanStatus {
  switch (status) {
    case "done":
      return "completed";
    case "progress":
      return "in-progress";
    case "review":
      return "need-help";
    default:
      return "pending";
  }
}

function planStatusToDb(status: PlanStatus): RawStudentTask["status"] {
  switch (status) {
    case "completed":
      return "done";
    case "in-progress":
      return "progress";
    case "need-help":
    case "failed":
      return "review";
    default:
      return "todo";
  }
}

function dbPriorityToPlan(
  priority: RawStudentTask["priority"]
): "high" | "medium" | "low" {
  if (priority === "high") return "high";
  if (priority === "low") return "low";
  return "medium";
}

function groupTasksIntoPlan(rows: RawStudentTask[]): PlanTask[] {
  const byTag = new Map<string, RawStudentTask[]>();
  for (const row of rows) {
    const key = row.tag || "General Study";
    const list = byTag.get(key) ?? [];
    list.push(row);
    byTag.set(key, list);
  }

  return Array.from(byTag.entries()).map(([tag, items], idx) => {
    const completedCount = items.filter((i) => i.status === "done").length;
    const anyInProgress = items.some((i) => i.status === "progress");
    const anyReview = items.some((i) => i.status === "review");
    const groupStatus: PlanStatus =
      items.length > 0 && completedCount === items.length
        ? "completed"
        : anyReview
          ? "need-help"
          : anyInProgress || completedCount > 0
            ? "in-progress"
            : "pending";

    const highCount = items.filter((i) => i.priority === "high").length;

    const subtasks: PlanSubtask[] = items.map((item) => ({
      id: item.id,
      title: item.title,
      description: item.due_at
        ? `Target date: ${new Date(item.due_at).toLocaleDateString("en-PK", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}`
        : `Tracked under ${tag}. Click the check circle to update progress.`,
      status: dbStatusToPlan(item.status),
      priority: dbPriorityToPlan(item.priority),
      tools: [tag],
    }));

    return {
      id: `group-${tag}`,
      title: tag,
      description: `${completedCount} of ${items.length} milestone${items.length === 1 ? "" : "s"} completed.`,
      status: groupStatus,
      priority: highCount > 0 ? "high" : "medium",
      level: idx,
      dependencies: [`${completedCount}/${items.length} done`],
      subtasks,
    };
  });
}

export function LearningPlanBoard({
  initialStudentTasks,
  courseOptions,
}: LearningPlanBoardProps) {
  const [rows, setRows] = useState<RawStudentTask[]>(initialStudentTasks);
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState(courseOptions[0] ?? "General Study");
  const [priority, setPriority] = useState<"low" | "med" | "high">("med");
  const [dueAt, setDueAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const planTasks = groupTasksIntoPlan(rows);

  async function handleAddMilestone(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/student/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          tag: tag.trim() || "General Study",
          priority,
          due_at: dueAt ? new Date(`${dueAt}T12:00:00Z`).toISOString() : null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        task?: RawStudentTask;
        error?: { message?: string };
      };
      if (!res.ok || !json.task) {
        setErrorMsg(json.error?.message ?? "Could not add milestone.");
      } else {
        setRows((prev) => [json.task as RawStudentTask, ...prev]);
        setTitle("");
        setDueAt("");
      }
    } catch {
      setErrorMsg("Network error while saving milestone.");
    } finally {
      setSaving(false);
    }
  }

  async function persistTaskStatus(
    taskId: string,
    dbStatus: RawStudentTask["status"]
  ) {
    const previous = rows;
    setRows((prev) =>
      prev.map((r) => (r.id === taskId ? { ...r, status: dbStatus } : r))
    );
    try {
      const res = await fetch("/api/student/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: taskId, status: dbStatus }),
      });
      if (!res.ok) {
        setRows(previous);
        setErrorMsg("Could not update milestone status.");
      }
    } catch {
      setRows(previous);
      setErrorMsg("Network error while updating milestone.");
    }
  }

  async function handleToggleSubtask(
    _groupId: string,
    subtaskId: string,
    nextStatus: PlanStatus
  ) {
    await persistTaskStatus(subtaskId, planStatusToDb(nextStatus));
  }

  async function handleDeleteSubtask(_groupId: string, subtaskId: string) {
    const previous = rows;
    setRows((prev) => prev.filter((r) => r.id !== subtaskId));
    setErrorMsg(null);
    window.dispatchEvent(new CustomEvent("ttsp:sound", { detail: "delete" }));
    try {
      const res = await fetch("/api/student/tasks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: subtaskId }),
      });
      if (!res.ok) {
        setRows(previous);
        setErrorMsg("Could not delete milestone from database.");
      }
    } catch {
      setRows(previous);
      setErrorMsg("Network error while deleting milestone.");
    }
  }

  async function handleToggleGroup(groupId: string, nextStatus: PlanStatus) {
    const targetTag = groupId.replace(/^group-/, "");
    const matching = rows.filter((r) => (r.tag || "General Study") === targetTag);
    const dbStatus = planStatusToDb(nextStatus);
    const previous = rows;

    setRows((prev) =>
      prev.map((r) =>
        (r.tag || "General Study") === targetTag ? { ...r, status: dbStatus } : r
      )
    );

    try {
      const results = await Promise.all(
        matching.map((m) =>
          fetch("/api/student/tasks", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: m.id, status: dbStatus }),
          })
        )
      );
      if (results.some((r) => !r.ok)) {
        setRows(previous);
        setErrorMsg("Could not update all milestones in this track.");
      }
    } catch {
      setRows(previous);
      setErrorMsg("Network error while updating track.");
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAddMilestone}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label
              htmlFor="plan-title"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
            >
              New Study Milestone
            </label>
            <input
              id="plan-title"
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Week 2 Lab Report"
              className="w-full rounded-xl border border-slate-200 bg-[#F7F7F7] px-3 py-2 text-sm text-[#0B0F14] placeholder:text-slate-400 focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="plan-track"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
            >
              Program / Track
            </label>
            <select
              id="plan-track"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F7F7F7] px-3 py-2 text-sm text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none"
            >
              <option value="General Study">General Study</option>
              {courseOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="plan-priority"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
            >
              Priority
            </label>
            <select
              id="plan-priority"
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as "low" | "med" | "high")
              }
              className="w-full rounded-xl border border-slate-200 bg-[#F7F7F7] px-3 py-2 text-sm text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none"
            >
              <option value="high">High</option>
              <option value="med">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0090D0] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#007BB3] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              )}
              Add
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label
              htmlFor="plan-due"
              className="text-xs font-medium text-slate-500"
            >
              Target date (optional):
            </label>
            <input
              id="plan-due"
              type="date"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="rounded-lg border border-slate-200 bg-[#F7F7F7] px-2.5 py-1 text-xs text-[#0B0F14] focus:border-[#0090D0] focus:bg-white focus:outline-none"
            />
          </div>
          {errorMsg && (
            <p className="text-xs font-medium text-[#C53030]" role="alert">
              {errorMsg}
            </p>
          )}
        </div>
      </form>

      <AgentPlan
        tasks={planTasks}
        title="Structured Learning Plan"
        subtitle="Click any track to expand its milestones, or click a status circle to persist progress directly to your Tech Titans account."
        emptyTitle="Your learning plan is empty"
        emptyDescription="Add your first study milestone above to organize your Tech Titans coursework into trackable steps."
        onToggleTaskStatus={handleToggleGroup}
        onToggleSubtaskStatus={handleToggleSubtask}
        onDeleteSubtask={handleDeleteSubtask}
      />
    </div>
  );
}
