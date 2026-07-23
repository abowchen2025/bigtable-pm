"use client";

import { useState } from "react";

interface Props {
  depth: number;
  initialName?: string;
  initialDeliverable?: string;
  submitLabel: string;
  busy: boolean;
  onSubmit: (name: string, deliverable: string) => void;
  onCancel: () => void;
}

/** inline 新增／編輯表單列：Enter 送出、Esc 取消 */
export function WbsItemForm({
  depth,
  initialName = "",
  initialDeliverable = "",
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState(initialName);
  const [deliverable, setDeliverable] = useState(initialDeliverable);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSubmit(name, deliverable);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
      className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50 py-2 pr-2 dark:border-zinc-800 dark:bg-zinc-900"
      style={{ paddingLeft: depth * 24 + 36 }}
    >
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="工作包名稱（名詞，例：需求規格書）"
        className="w-64 rounded border border-zinc-300 px-2 py-1 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      />
      <input
        value={deliverable}
        onChange={(e) => setDeliverable(e.target.value)}
        placeholder="可檢核產出（選填）"
        className="flex-1 rounded border border-zinc-300 px-2 py-1 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      />
      <button
        type="submit"
        disabled={!name.trim() || busy}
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
