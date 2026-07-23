"use client";

import { useState } from "react";
import {
  RATE_TYPE_LABELS,
  RESOURCE_TYPES,
  RESOURCE_TYPE_LABELS,
  type RateType,
  type ResourceType,
} from "@/lib/resource-meta";
import { ResourceForm, type ResourceFormValues } from "./ResourceForm";

/** 資源在前端使用的形狀（可序列化，跨 RSC 邊界傳入） */
export interface ResourceItem {
  id: string;
  name: string;
  type: string;
  rateType: string;
  unit: string;
  unitPrice: number;
  notes: string | null;
}

type Filter = "all" | ResourceType;

type FormState = { mode: "create" } | { mode: "edit"; id: string } | null;

const TYPE_BADGE_CLASS: Record<ResourceType, string> = {
  human: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  machine: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  material: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
};

const formatPrice = (r: ResourceItem) =>
  `NT$ ${r.unitPrice.toLocaleString("zh-TW")}／${r.unit}`;

/** 表單值 → API body（單價字串轉數字；工時制的 unit 由後端統一為「小時」） */
const toBody = (values: ResourceFormValues) => ({
  name: values.name,
  type: values.type,
  rateType: values.rateType,
  unit: values.unit,
  unitPrice: Number(values.unitPrice),
  notes: values.notes,
});

export function ResourcePanel({
  projectId,
  initialResources,
}: {
  projectId: string;
  initialResources: ResourceItem[];
}) {
  const [resources, setResources] = useState(initialResources);
  const [filter, setFilter] = useState<Filter>("all");
  const [form, setForm] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);

  /** 共用的 mutation 流程：成功關表單＋用回應更新本地清單，失敗 alert 後端訊息 */
  const mutate = async (
    url: string,
    method: string,
    body: unknown,
    failMessage: string,
    apply: (data: ResourceItem) => void
  ) => {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers:
          body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        alert(data?.error ?? failMessage);
        return;
      }
      setForm(null);
      apply(data);
    } finally {
      setBusy(false);
    }
  };

  const create = (values: ResourceFormValues) =>
    mutate("/api/resources", "POST", { projectId, ...toBody(values) }, "新增資源失敗", (created) =>
      setResources((prev) => [...prev, created])
    );

  const update = (id: string, values: ResourceFormValues) =>
    mutate(`/api/resources/${id}`, "PATCH", toBody(values), "更新資源失敗", (updated) =>
      setResources((prev) => prev.map((r) => (r.id === id ? updated : r)))
    );

  const remove = async (resource: ResourceItem) => {
    if (!window.confirm(`確定刪除資源「${resource.name}」？`)) return;
    await mutate(
      `/api/resources/${resource.id}`,
      "DELETE",
      undefined,
      "刪除資源失敗",
      () => setResources((prev) => prev.filter((r) => r.id !== resource.id))
    );
  };

  const countBy = (type: ResourceType) =>
    resources.filter((r) => r.type === type).length;
  const visible =
    filter === "all" ? resources : resources.filter((r) => r.type === filter);

  const filterButton = (value: Filter, label: string, count: number) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={`rounded px-2 py-1 text-xs ${
        filter === value
          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
          : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
      }`}
    >
      {label}（{count}）
    </button>
  );

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center gap-1 border-b border-zinc-100 px-2 py-2 dark:border-zinc-800">
        {filterButton("all", "全部", resources.length)}
        {RESOURCE_TYPES.map((t) =>
          filterButton(t, RESOURCE_TYPE_LABELS[t], countBy(t))
        )}
      </div>

      {visible.length === 0 && form?.mode !== "create" && (
        <p className="px-4 py-6 text-sm text-zinc-400">
          {resources.length === 0
            ? "還沒有資源，點下方「＋ 新增資源」建立人力／機具／材料"
            : "此類型沒有資源"}
        </p>
      )}

      {visible.map((resource) =>
        form?.mode === "edit" && form.id === resource.id ? (
          <ResourceForm
            key={resource.id}
            initial={{
              name: resource.name,
              type: resource.type as ResourceType,
              rateType: resource.rateType as RateType,
              unit: resource.rateType === "hourly" ? "" : resource.unit,
              unitPrice: String(resource.unitPrice),
              notes: resource.notes ?? "",
            }}
            submitLabel="儲存"
            busy={busy}
            onSubmit={(values) => update(resource.id, values)}
            onCancel={() => setForm(null)}
          />
        ) : (
          <div
            key={resource.id}
            className="group flex items-center gap-2 border-b border-zinc-100 px-3 py-1.5 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
          >
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                TYPE_BADGE_CLASS[resource.type as ResourceType] ??
                TYPE_BADGE_CLASS.human
              }`}
            >
              {RESOURCE_TYPE_LABELS[resource.type as ResourceType] ??
                resource.type}
            </span>
            <span className="text-sm text-zinc-800 dark:text-zinc-200">
              {resource.name}
            </span>
            <span className="shrink-0 text-xs text-zinc-400">
              {RATE_TYPE_LABELS[resource.rateType as RateType] ??
                resource.rateType}
            </span>
            <span className="shrink-0 font-mono text-xs text-zinc-500">
              {formatPrice(resource)}
            </span>
            {resource.notes && (
              <span
                className="truncate text-xs text-zinc-400"
                title={resource.notes}
              >
                {resource.notes}
              </span>
            )}
            <span className="ml-auto flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                onClick={() => setForm({ mode: "edit", id: resource.id })}
                className="rounded px-2 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              >
                編輯
              </button>
              <button
                onClick={() => remove(resource)}
                className="rounded px-2 py-0.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
              >
                刪除
              </button>
            </span>
          </div>
        )
      )}

      {form?.mode === "create" && (
        <ResourceForm
          submitLabel="新增"
          busy={busy}
          onSubmit={create}
          onCancel={() => setForm(null)}
        />
      )}

      <div className="px-2 py-2">
        <button
          onClick={() => setForm({ mode: "create" })}
          className="rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          ＋ 新增資源
        </button>
      </div>
    </div>
  );
}
