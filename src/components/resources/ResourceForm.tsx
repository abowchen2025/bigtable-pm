"use client";

import { useState } from "react";
import {
  DEFAULT_RATE_TYPE_BY_RESOURCE_TYPE,
  HOURLY_UNIT_LABEL,
  RATE_TYPES,
  RATE_TYPE_LABELS,
  RESOURCE_TYPES,
  RESOURCE_TYPE_LABELS,
  type RateType,
  type ResourceType,
} from "@/lib/resource-meta";

export interface ResourceFormValues {
  name: string;
  type: ResourceType;
  rateType: RateType;
  unit: string; // 數量制才使用；工時制固定「小時」
  unitPrice: string; // 表單內存字串，送出時由呼叫端轉數字
  notes: string;
}

interface Props {
  initial?: Partial<ResourceFormValues>;
  submitLabel: string;
  busy: boolean;
  onSubmit: (values: ResourceFormValues) => void;
  onCancel: () => void;
}

const inputClass =
  "rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

/** 資源 inline 新增／編輯表單：Enter 送出、Esc 取消 */
export function ResourceForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: Props) {
  const [values, setValues] = useState<ResourceFormValues>({
    name: initial?.name ?? "",
    type: initial?.type ?? "human",
    rateType:
      initial?.rateType ??
      DEFAULT_RATE_TYPE_BY_RESOURCE_TYPE[initial?.type ?? "human"],
    unit: initial?.unit ?? "",
    unitPrice: initial?.unitPrice ?? "",
    notes: initial?.notes ?? "",
  });
  // 使用者手動改過計價方式後，切換類型就不再自動覆寫他的選擇
  const [rateTypeTouched, setRateTypeTouched] = useState(
    initial?.rateType !== undefined
  );

  const set = <K extends keyof ResourceFormValues>(
    key: K,
    value: ResourceFormValues[K]
  ) => setValues((prev) => ({ ...prev, [key]: value }));

  const changeType = (type: ResourceType) => {
    setValues((prev) => ({
      ...prev,
      type,
      rateType: rateTypeTouched
        ? prev.rateType
        : DEFAULT_RATE_TYPE_BY_RESOURCE_TYPE[type],
    }));
  };

  const price = Number(values.unitPrice);
  const valid =
    values.name.trim() !== "" &&
    values.unitPrice.trim() !== "" &&
    Number.isFinite(price) &&
    price >= 0 &&
    (values.rateType === "hourly" || values.unit.trim() !== "");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(values);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
      className="flex flex-wrap items-center gap-2 border-b border-zinc-100 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <input
        autoFocus
        value={values.name}
        onChange={(e) => set("name", e.target.value)}
        placeholder="資源名稱（人名／機具名／材料名）"
        className={`${inputClass} w-48`}
      />
      <select
        value={values.type}
        onChange={(e) => changeType(e.target.value as ResourceType)}
        className={inputClass}
      >
        {RESOURCE_TYPES.map((t) => (
          <option key={t} value={t}>
            {RESOURCE_TYPE_LABELS[t]}
          </option>
        ))}
      </select>
      <select
        value={values.rateType}
        onChange={(e) => {
          setRateTypeTouched(true);
          set("rateType", e.target.value as RateType);
        }}
        className={inputClass}
      >
        {RATE_TYPES.map((r) => (
          <option key={r} value={r}>
            {RATE_TYPE_LABELS[r]}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1 text-xs text-zinc-500">
        單位
        {values.rateType === "hourly" ? (
          <span className="rounded border border-zinc-200 bg-zinc-100 px-2 py-1 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
            {HOURLY_UNIT_LABEL}
          </span>
        ) : (
          <input
            value={values.unit}
            onChange={(e) => set("unit", e.target.value)}
            placeholder="個／噸／式…"
            className={`${inputClass} w-20`}
          />
        )}
      </label>
      <label className="flex items-center gap-1 text-xs text-zinc-500">
        單價 NT$
        <input
          type="number"
          min={0}
          step="any"
          value={values.unitPrice}
          onChange={(e) => set("unitPrice", e.target.value)}
          placeholder="0"
          className={`${inputClass} w-24`}
        />
      </label>
      <input
        value={values.notes}
        onChange={(e) => set("notes", e.target.value)}
        placeholder="備註（選填）"
        className={`${inputClass} min-w-36 flex-1`}
      />
      <button
        type="submit"
        disabled={!valid || busy}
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
