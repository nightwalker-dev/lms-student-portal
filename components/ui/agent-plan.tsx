"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  CircleAlert,
  CircleDotDashed,
  CircleX,
  ListChecks,
  Trash2,
} from "lucide-react";
import {
  motion,
  AnimatePresence,
  LayoutGroup,
  useReducedMotion,
} from "framer-motion";

export type PlanStatus =
  | "completed"
  | "in-progress"
  | "pending"
  | "need-help"
  | "failed";

export interface PlanSubtask {
  id: string;
  title: string;
  description: string;
  status: PlanStatus;
  priority: "high" | "medium" | "low";
  tools?: string[];
}

export interface PlanTask {
  id: string;
  title: string;
  description: string;
  status: PlanStatus;
  priority: "high" | "medium" | "low";
  level: number;
  dependencies: string[];
  subtasks: PlanSubtask[];
}

export interface AgentPlanProps {
  tasks: PlanTask[];
  title?: string;
  subtitle?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  defaultExpandedIds?: string[];
  onToggleTaskStatus?: (
    taskId: string,
    nextStatus: PlanStatus
  ) => Promise<void> | void;
  onToggleSubtaskStatus?: (
    taskId: string,
    subtaskId: string,
    nextStatus: PlanStatus
  ) => Promise<void> | void;
  onDeleteSubtask?: (
    taskId: string,
    subtaskId: string
  ) => Promise<void> | void;
  className?: string;
}

const STATUS_CYCLE: PlanStatus[] = [
  "pending",
  "in-progress",
  "completed",
  "need-help",
];

function getNextStatus(current: PlanStatus): PlanStatus {
  const idx = STATUS_CYCLE.indexOf(current);
  if (idx === -1) return "pending";
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length] ?? "pending";
}

function StatusIcon({
  status,
  size = "md",
}: {
  status: PlanStatus;
  size?: "sm" | "md";
}) {
  const cls = size === "sm" ? "h-3.5 w-3.5" : "h-[18px] w-[18px]";
  if (status === "completed") {
    return <CheckCircle2 className={`${cls} text-[#17996A]`} strokeWidth={1.75} />;
  }
  if (status === "in-progress") {
    return (
      <CircleDotDashed className={`${cls} text-[#0090D0]`} strokeWidth={1.75} />
    );
  }
  if (status === "need-help") {
    return <CircleAlert className={`${cls} text-[#B7791F]`} strokeWidth={1.75} />;
  }
  if (status === "failed") {
    return <CircleX className={`${cls} text-[#C53030]`} strokeWidth={1.75} />;
  }
  return <Circle className={`${cls} text-slate-400`} strokeWidth={1.75} />;
}

function statusBadgeClass(status: PlanStatus): string {
  switch (status) {
    case "completed":
      return "bg-[#17996A]/15 text-[#106E4D]";
    case "in-progress":
      return "bg-[#0090D0]/15 text-[#0090D0]";
    case "need-help":
      return "bg-[#B7791F]/15 text-[#B7791F]";
    case "failed":
      return "bg-[#C53030]/15 text-[#C53030]";
    default:
      return "bg-slate-200/70 text-slate-600";
  }
}

export function AgentPlan({
  tasks,
  title,
  subtitle,
  emptyTitle = "No learning milestones yet",
  emptyDescription = "Enroll in a cohort or add a study milestone to track your structured learning roadmap.",
  defaultExpandedIds,
  onToggleTaskStatus,
  onToggleSubtaskStatus,
  onDeleteSubtask,
  className = "",
}: AgentPlanProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [expandedTasks, setExpandedTasks] = useState<string[]>(
    defaultExpandedIds ?? (tasks[0] ? [tasks[0].id] : [])
  );
  const [expandedSubtasks, setExpandedSubtasks] = useState<
    Record<string, boolean>
  >({});

  const toggleTaskExpansion = (taskId: string) => {
    setExpandedTasks((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId]
    );
  };

  const toggleSubtaskExpansion = (taskId: string, subtaskId: string) => {
    const key = `${taskId}-${subtaskId}`;
    setExpandedSubtasks((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleTaskStatusClick = (task: PlanTask) => {
    const next = getNextStatus(task.status);
    void onToggleTaskStatus?.(task.id, next);
  };

  const handleSubtaskStatusClick = (taskId: string, subtask: PlanSubtask) => {
    const next = getNextStatus(subtask.status);
    void onToggleSubtaskStatus?.(taskId, subtask.id, next);
  };

  const taskVariants = {
    hidden: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : -5,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0.15 }
        : {
            type: "spring" as const,
            stiffness: 420,
            damping: 30,
          },
    },
  };

  const subtaskListVariants = {
    hidden: {
      opacity: 0,
      height: 0,
      overflow: "hidden" as const,
    },
    visible: {
      height: "auto",
      opacity: 1,
      overflow: "visible" as const,
      transition: {
        duration: prefersReducedMotion ? 0.12 : 0.25,
        staggerChildren: prefersReducedMotion ? 0 : 0.04,
        when: "beforeChildren" as const,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
    exit: {
      height: 0,
      opacity: 0,
      overflow: "hidden" as const,
      transition: {
        duration: prefersReducedMotion ? 0.1 : 0.2,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  };

  const subtaskVariants = {
    hidden: {
      opacity: 0,
      x: prefersReducedMotion ? 0 : -8,
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: prefersReducedMotion
        ? { duration: 0.12 }
        : {
            type: "spring" as const,
            stiffness: 420,
            damping: 26,
          },
    },
    exit: {
      opacity: 0,
      x: prefersReducedMotion ? 0 : -8,
      transition: { duration: 0.15 },
    },
  };

  const subtaskDetailsVariants = {
    hidden: {
      opacity: 0,
      height: 0,
      overflow: "hidden" as const,
    },
    visible: {
      opacity: 1,
      height: "auto",
      overflow: "visible" as const,
      transition: {
        duration: prefersReducedMotion ? 0.1 : 0.22,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
    exit: {
      opacity: 0,
      height: 0,
      overflow: "hidden" as const,
      transition: { duration: 0.15 },
    },
  };

  return (
    <div className={`w-full ${className}`}>
      <motion.div
        className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
        }}
      >
        {(title || subtitle) && (
          <div className="border-b border-slate-100 px-5 py-4">
            {title && (
              <h2 className="text-base font-semibold text-[#0B0F14]">{title}</h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
        )}

        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0090D0]/10 text-[#0090D0]">
              <ListChecks className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#0B0F14]">
              {emptyTitle}
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              {emptyDescription}
            </p>
          </div>
        ) : (
          <LayoutGroup>
            <div className="p-4 overflow-hidden">
              <ul className="space-y-1 overflow-hidden">
                {tasks.map((task, index) => {
                  const isExpanded = expandedTasks.includes(task.id);
                  const isCompleted = task.status === "completed";

                  return (
                    <motion.li
                      key={task.id}
                      className={index !== 0 ? "mt-1 border-t border-slate-100 pt-2" : ""}
                      initial="hidden"
                      animate="visible"
                      variants={taskVariants}
                    >
                      {/* Task row */}
                      <motion.div
                        className="group flex items-center rounded-xl px-3 py-2 transition-colors hover:bg-slate-50"
                      >
                        <motion.button
                          type="button"
                          aria-label={`Toggle status for ${task.title}`}
                          className="mr-2.5 flex-shrink-0 cursor-pointer rounded-full p-0.5 focus:outline-none focus:ring-2 focus:ring-[#0090D0]"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTaskStatusClick(task);
                          }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                        >
                          <AnimatePresence mode="wait">
                            <motion.span
                              key={task.status}
                              className="block"
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { opacity: 0, scale: 0.85 }
                              }
                              animate={{ opacity: 1, scale: 1 }}
                              exit={
                                prefersReducedMotion
                                  ? undefined
                                  : { opacity: 0, scale: 0.85 }
                              }
                              transition={{ duration: 0.16 }}
                            >
                              <StatusIcon status={task.status} size="md" />
                            </motion.span>
                          </AnimatePresence>
                        </motion.button>

                        <button
                          type="button"
                          className="flex min-w-0 flex-grow cursor-pointer items-center justify-between gap-2 text-left focus:outline-none"
                          onClick={() => toggleTaskExpansion(task.id)}
                          aria-expanded={isExpanded}
                        >
                          <div className="min-w-0 flex-1 truncate">
                            <span
                              className={`text-sm font-medium ${
                                isCompleted
                                  ? "text-slate-400 line-through"
                                  : "text-[#0B0F14]"
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>

                          <div className="flex flex-shrink-0 items-center gap-2 text-xs">
                            {task.dependencies.length > 0 && (
                              <div className="hidden sm:flex items-center gap-1">
                                {task.dependencies.map((dep, idx) => (
                                  <span
                                    key={`${task.id}-dep-${idx}`}
                                    className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                                  >
                                    {dep}
                                  </span>
                                ))}
                              </div>
                            )}

                            <motion.span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusBadgeClass(task.status)}`}
                              key={`${task.id}-${task.status}`}
                              initial={prefersReducedMotion ? false : { scale: 0.96 }}
                              animate={{ scale: 1 }}
                              transition={{ duration: 0.2 }}
                            >
                              {task.status}
                            </motion.span>
                          </div>
                        </button>
                      </motion.div>

                      {/* Subtasks */}
                      <AnimatePresence mode="wait">
                        {isExpanded && (
                          <motion.div
                            className="relative overflow-hidden"
                            variants={subtaskListVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                          >
                            <div className="ml-6 border-l-2 border-dashed border-slate-200 pl-4 py-1.5">
                              {task.description && (
                                <p className="mb-2 text-xs text-slate-500">
                                  {task.description}
                                </p>
                              )}
                              {task.subtasks.length > 0 && (
                                <ul className="space-y-1">
                                  {task.subtasks.map((subtask) => {
                                    const subKey = `${task.id}-${subtask.id}`;
                                    const isSubExpanded = Boolean(
                                      expandedSubtasks[subKey]
                                    );
                                    const isSubDone =
                                      subtask.status === "completed";

                                    return (
                                      <motion.li
                                        key={subtask.id}
                                        className="group/sub flex flex-col py-0.5"
                                        variants={subtaskVariants}
                                      >
                                        <div className="flex items-center rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-50">
                                          <motion.button
                                            type="button"
                                            aria-label={`Toggle ${subtask.title}`}
                                            className="mr-2 flex-shrink-0 cursor-pointer rounded-full p-0.5 focus:outline-none focus:ring-2 focus:ring-[#0090D0]"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleSubtaskStatusClick(
                                                task.id,
                                                subtask
                                              );
                                            }}
                                            whileTap={
                                              prefersReducedMotion
                                                ? undefined
                                                : { scale: 0.9 }
                                            }
                                          >
                                            <StatusIcon
                                              status={subtask.status}
                                              size="sm"
                                            />
                                          </motion.button>

                                          <button
                                            type="button"
                                            className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left text-xs focus:outline-none"
                                            onClick={() =>
                                              toggleSubtaskExpansion(
                                                task.id,
                                                subtask.id
                                              )
                                            }
                                            aria-expanded={isSubExpanded}
                                          >
                                            <span
                                              className={`truncate ${
                                                isSubDone
                                                  ? "text-slate-400 line-through"
                                                  : "text-slate-700 font-medium"
                                              }`}
                                            >
                                              {subtask.title}
                                            </span>
                                            <span className="flex-shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                                              {subtask.status} · {subtask.priority}
                                            </span>
                                          </button>

                                          {onDeleteSubtask && (
                                            <button
                                              type="button"
                                              data-sound="delete"
                                              aria-label={`Delete ${subtask.title}`}
                                              title="Delete milestone"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                void onDeleteSubtask(
                                                  task.id,
                                                  subtask.id
                                                );
                                              }}
                                              className="ml-2 flex-shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          )}
                                        </div>

                                        <AnimatePresence mode="wait">
                                          {isSubExpanded && (
                                            <motion.div
                                              className="ml-6 mt-1 border-l border-dashed border-slate-200 pl-3 pb-1 text-xs text-slate-500"
                                              variants={subtaskDetailsVariants}
                                              initial="hidden"
                                              animate="visible"
                                              exit="exit"
                                            >
                                              <p className="py-1 leading-relaxed">
                                                {subtask.description}
                                              </p>
                                              {subtask.tools &&
                                                subtask.tools.length > 0 && (
                                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 pb-1">
                                                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                      Resources:
                                                    </span>
                                                    {subtask.tools.map(
                                                      (tool, idx) => (
                                                        <span
                                                          key={`${subtask.id}-tool-${idx}`}
                                                          className="rounded-md bg-[#0090D0]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#0090D0]"
                                                        >
                                                          {tool}
                                                        </span>
                                                      )
                                                    )}
                                                  </div>
                                                )}
                                            </motion.div>
                                          )}
                                        </AnimatePresence>
                                      </motion.li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          </LayoutGroup>
        )}
      </motion.div>
    </div>
  );
}

export default AgentPlan;
