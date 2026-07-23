"use client";

import { useState } from "react";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/task-status";

export interface TaskFormValues {
  name: string;
  status: TaskStatus;
  startDate: string; // "YYYY-MM-DD"，空字串代表未設定
  endDate: string;
  notes: string;
  predecessorId: string; // Phase 1 限定單選；空字串代表無前置任務
}

export interface TaskOption {
  id: string;
  label: string; // 例：「1.1 需求規格書｜確認需求」
}

interface Props {
  depth: number;
  initial?: Partial<TaskFormValues>;
  predecessorOptions: TaskOption[]; // 呼叫端先排除任務自己
  submitLabel: string;
  busy: boolean;
  onSubmit: (values: TaskFormValues) => void;
  onCancel: () => void;
}

const inputClass =
  "rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

/** 任務 inline 新增／編輯表單：Enter 送出、Esc 取消 */
export function TaskForm({
  depth,
  initial,
  predecessorOptions,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: Props) {
  const [values, setValues] = useState<TaskFormValues>({
    name: initial?.name ?? "",
    status: initial?.status ?? "not_started",
    startDate: initial?.startDate ?? "",
    endDate: initial?.endDate ?? "",
    notes: initial?.notes ?? "",
    predecessorId: initial?.predecessorId ?? "",
  });
  const set = <K extends keyof TaskFormValues>(
    key: K,
    value: TaskFormValues[K]
  ) => setValues((prev) => ({ ...prev, [key]: value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (values.name.trim()) onSubmit(values);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
      className="flex flex-wrap items-center gap-2 border-b border-zinc-100 bg-zinc-50 py-2 pr-2 dark:border-zinc-800 dark:bg-zinc-900"
      style={{ paddingLeft: depth * 24 + 36 }}
    >
      <input
        autoFocus
        value={values.name}
        onChange={(e) => set("name", e.target.value)}
        placeholder="任務名稱（動詞開頭，例：確認需求）"
        className={`${inputClass} w-56`}
      />
      <select
        value={values.status}
        onChange={(e) => set("status", e.target.value as TaskStatus)}
        className={inputClass}
      >
        {TASK_STATUSES.map((s) => (
          <option key={s} value={s}>
            {TASK_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1 text-xs text-zinc-500">
        開始
        <input
          type="date"
          value={values.startDate}
          onChange={(e) => set("startDate", e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="flex items-center gap-1 text-xs text-zinc-500">
        結束
        <input
          type="date"
          value={values.endDate}
          onChange={(e) => set("endDate", e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="flex items-center gap-1 text-xs text-zinc-500">
        前置
        <select
          value={values.predecessorId}
          onChange={(e) => set("predecessorId", e.target.value)}
          className={`${inputClass} max-w-52`}
        >
          <option value="">（無）</option>
          {predecessorOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <input
        value={values.notes}
        onChange={(e) => set("notes", e.target.value)}
        placeholder="備註（選填）"
        className={`${inputClass} min-w-40 flex-1`}
      />
      <button
        type="submit"
        disabled={!values.name.trim() || busy}
        className="rounded bg-zinc-900 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-700 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {submitLabel}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="rounded px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
      >
        取消
      </button>
    </form>
  );
}
