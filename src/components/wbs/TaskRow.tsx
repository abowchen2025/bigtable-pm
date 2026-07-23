"use client";

import type { TaskNode } from "@/lib/wbs-tree";
import { TASK_STATUS_LABELS, type TaskStatus } from "@/lib/task-status";

const STATUS_BADGE_CLASS: Record<TaskStatus, string> = {
  not_started:
    "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  in_progress: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  done: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
};

interface Props {
  task: TaskNode;
  depth: number;
  onEdit: (id: string) => void;
  onDelete: (task: TaskNode) => void;
}

/** 單一任務列（掛在工作包底下，縮排一層、資訊密度低於工作包列） */
export function TaskRow({ task, depth, onEdit, onDelete }: Props) {
  const status = (task.status as TaskStatus) ?? "not_started";
  const dates =
    task.startDate || task.endDate
      ? `${task.startDate ?? "？"} → ${task.endDate ?? "？"}`
      : null;

  return (
    <div
      className="group flex items-center gap-2 border-b border-zinc-100 py-1.5 pr-2 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
      style={{ paddingLeft: depth * 24 + 36 }}
    >
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${STATUS_BADGE_CLASS[status] ?? STATUS_BADGE_CLASS.not_started}`}
      >
        {TASK_STATUS_LABELS[status] ?? task.status}
      </span>
      <span className="text-sm text-zinc-800 dark:text-zinc-200">
        {task.name}
      </span>
      {dates && (
        <span className="shrink-0 font-mono text-xs text-zinc-400">{dates}</span>
      )}
      {task.predecessors.length > 0 && (
        <span className="truncate text-xs text-zinc-400">
          前置：{task.predecessors.map((p) => p.name).join("、")}
        </span>
      )}
      {task.notes && (
        <span className="truncate text-xs text-zinc-400" title={task.notes}>
          {task.notes}
        </span>
      )}
      <span className="ml-auto flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          onClick={() => onEdit(task.id)}
          className="rounded px-2 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
        >
          編輯
        </button>
        <button
          onClick={() => onDelete(task)}
          className="rounded px-2 py-0.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
        >
          刪除
        </button>
      </span>
    </div>
  );
}
