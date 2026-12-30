"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PollVote, type PollOption } from "@/components/ui/beui-poll-vote";
import { ShaderAnimation } from "@/components/ui/shader-animation";

export interface LivePollItem {
  id: string;
  question: string;
  description: string | null;
  course_title: string | null;
  cohort_name: string | null;
  created_at: string;
  options: PollOption[];
  my_vote: string | null;
}

interface LivePollsBoardProps {
  initialPolls: LivePollItem[];
  canManage: boolean;
  courses: Array<{ id: string; title: string }>;
  cohorts: Array<{ id: string; name: string }>;
}

export function LivePollsBoard({
  initialPolls,
  canManage,
  courses,
  cohorts,
}: LivePollsBoardProps) {
  const router = useRouter();
  const [polls, setPolls] = useState<LivePollItem[]>(initialPolls);
  const [soundOn, setSoundOn] = useState(true);
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [optionInputs, setOptionInputs] = useState<string[]>(["", "", ""]);
  const [courseId, setCourseId] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleVote(pollId: string, optionId: string | null) {
    if (!optionId) return;
    const prev = polls;
    setPolls((list) =>
      list.map((p) => (p.id === pollId ? { ...p, my_vote: optionId } : p))
    );
    try {
      const res = await fetch("/api/polls", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poll_id: pollId, option_id: optionId }),
      });
      if (!res.ok) {
        setPolls(prev);
        setFeedback({ type: "err", text: "Could not save your vote." });
      }
    } catch {
      setPolls(prev);
      setFeedback({ type: "err", text: "Network error saving vote." });
    }
  }

  async function handleCreatePoll(e: FormEvent) {
    e.preventDefault();
    const cleaned = optionInputs
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, idx) => ({ id: `opt_${idx + 1}`, label }));

    if (!question.trim() || cleaned.length < 2) {
      setFeedback({
        type: "err",
        text: "Enter a poll question and at least 2 answer options.",
      });
      return;
    }

    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/polls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim(),
          description: description.trim() || null,
          options: cleaned,
          course_id: courseId || null,
          cohort_id: cohortId || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        poll?: {
          id: string;
          question: string;
          description: string | null;
          created_at: string;
        };
        error?: { message?: string };
      };
      if (!res.ok || !json.poll) {
        setFeedback({
          type: "err",
          text: json.error?.message ?? "Could not publish poll.",
        });
      } else {
        const cTitle = courses.find((c) => c.id === courseId)?.title ?? null;
        const coName = cohorts.find((c) => c.id === cohortId)?.name ?? null;
        setPolls((prev) => [
          {
            id: json.poll!.id,
            question: json.poll!.question,
            description: json.poll!.description,
            course_title: cTitle,
            cohort_name: coName,
            created_at: json.poll!.created_at,
            options: cleaned.map((o) => ({ ...o, votes: 0 })),
            my_vote: null,
          },
          ...prev,
        ]);
        setQuestion("");
        setDescription("");
        setOptionInputs(["", "", ""]);
        setFeedback({ type: "ok", text: "Live poll published to the portal." });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error creating poll." });
    } finally {
      setCreating(false);
    }
  }

  async function handleDeletePoll(id: string) {
    const prev = polls;
    setPolls((list) => list.filter((p) => p.id !== id));
    try {
      const res = await fetch("/api/polls", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        setPolls(prev);
        setFeedback({ type: "err", text: "Could not archive poll." });
      }
    } catch {
      setPolls(prev);
      setFeedback({ type: "err", text: "Network error archiving poll." });
    }
  }

  return (
    <div className="space-y-6">
      {/* WebGL Shader Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#0B0F14] text-white shadow-xs min-h-[180px] flex items-center">
        <div className="absolute inset-0 opacity-85">
          <ShaderAnimation className="h-full w-full" />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0F14]/85 via-[#0B0F14]/55 to-transparent"
        />
        <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-4 p-6 sm:p-8">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-md border border-white/20">
              <BarChart3 className="h-3.5 w-3.5 text-[#7DD3FC]" />
              Live Cohort Pulse
            </span>
            <h2 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
              Tech Titans Interactive Polls &amp; Feedback
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
              Vote on upcoming workshop topics, session timings, and cohort
              decisions. Votes sync live to your Tech Titans account.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4 text-[#7DD3FC]" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-300" />
            )}
            <span>{soundOn ? "Vote Sound: On" : "Vote Sound: Muted"}</span>
          </button>
        </div>
      </div>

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

      {/* Admin / Instructor Poll Creator */}
      {canManage && (
        <form
          onSubmit={handleCreatePoll}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[#0090D0]" />
            <h3 className="text-base font-semibold text-[#0B0F14]">
              Create a Live Poll (Admin &amp; Instructors)
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Poll Question
              </label>
              <input
                type="text"
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Which hands-on lab should we run this Saturday?"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Course (optional)
              </label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Target Cohort (optional)
              </label>
              <select
                value={cohortId}
                onChange={(e) => setCohortId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm"
              >
                <option value="">All Portal Students</option>
                {cohorts.map((co) => (
                  <option key={co.id} value={co.id}>
                    {co.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Options (minimum 2)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {optionInputs.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={opt}
                  onChange={(e) =>
                    setOptionInputs((prev) =>
                      prev.map((v, i) => (i === idx ? e.target.value : v))
                    )
                  }
                  placeholder={`Option ${idx + 1}`}
                  className="w-full rounded-xl border border-slate-300 bg-[#FAFAFA] px-3 py-2 text-sm focus:border-[#0090D0] focus:bg-white focus:outline-none"
                />
              ))}
            </div>
            {optionInputs.length < 6 && (
              <button
                type="button"
                onClick={() => setOptionInputs((prev) => [...prev, ""])}
                className="text-xs font-semibold text-[#0090D0] hover:underline cursor-pointer"
              >
                + Add another option
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0090D0] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#007BB3] disabled:opacity-60 cursor-pointer"
          >
            {creating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>Publish Live Poll</span>
          </button>
        </form>
      )}

      {/* Active Polls Grid */}
      {polls.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0090D0]/10 text-[#0090D0]">
            <BarChart3 className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm font-semibold text-[#0B0F14]">
            No live polls published yet
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            {canManage
              ? "Use the form above to publish your first live cohort poll."
              : "When your instructor or administrator publishes a poll, you can vote and view live results here."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {polls.map((poll) => (
            <article
              key={poll.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#17996A]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#106E4D]">
                      Live Poll
                    </span>
                    {poll.course_title && (
                      <span className="rounded-full bg-[#0090D0]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0090D0]">
                        {poll.course_title}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {poll.cohort_name ?? "All Students"}
                    </span>
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      onClick={() => handleDeletePoll(poll.id)}
                      aria-label={`Archive ${poll.question}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#C53030] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <h3 className="mt-3 text-base font-semibold text-[#0B0F14]">
                  {poll.question}
                </h3>
                {poll.description && (
                  <p className="mt-1 text-xs text-slate-500">
                    {poll.description}
                  </p>
                )}

                <div className="mt-4">
                  <PollVote
                    options={poll.options}
                    value={poll.my_vote}
                    onValueChange={(optId) => handleVote(poll.id, optId)}
                    sound={soundOn}
                    className="max-w-none"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
