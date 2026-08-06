"use client";

import { useMemo, useState } from "react";
import {
  RESOURCE_TYPE_BADGE_CLASS,
  RESOURCE_TYPE_LABELS,
  type ResourceType,
} from "@/lib/resource-meta";
import {
  assignedCountByTask,
  cellKey,
  columnTotals,
  type AssignmentCell,
} from "@/lib/assignment-matrix";

/** 資源欄（橫軸）：CLAUDE.md 規格橫軸＝資源 */
export interface MatrixResource {
  id: string;
  name: string;
  type: string;
  rateType: string;
  unit: string;
}

/** 任務列（縱軸），依所屬工作包分群 */
export interface MatrixTask {
  id: string;
  name: string;
}

export interface MatrixGroup {
  id: string;
  code: string;
  name: string;
  tasks: MatrixTask[];
}

export interface MatrixCell {
  taskId: string;
  resourceId: string;
  amount: number;
}

/** 靠左固定欄（任務名）與表頭的共用底色，水平捲動時不透出下方格線 */
const STICKY_CELL =
  "sticky left-0 z-10 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800";

export function AssignmentMatrix({
  groups,
  resources,
  initialCells,
}: {
  groups: MatrixGroup[];
  resources: MatrixResource[];
  initialCells: MatrixCell[];
}) {
  // saved：已落地的格值（cellKey → amount），欄小計與列計數都由它衍生
  const [saved, setSaved] = useState<Map<string, number>>(
    () =>
      new Map(
        initialCells
          .filter((c) => c.amount > 0)
          .map((c) => [cellKey(c.taskId, c.resourceId), c.amount])
      )
  );
  // values：輸入框當前文字（可為編輯中的暫態，尚未送出）
  const [values, setValues] = useState<Map<string, string>>(
    () =>
      new Map(
        initialCells
          .filter((c) => c.amount > 0)
          .map((c) => [cellKey(c.taskId, c.resourceId), String(c.amount)])
      )
  );
  const [busyCell, setBusyCell] = useState<string | null>(null);

  const tasks = groups.flatMap((g) => g.tasks);

  // 由 saved 還原成扁平格子清單，餵給經單元測試的純函式算小計／計數
  const savedCells: AssignmentCell[] = useMemo(() => {
    const cells: AssignmentCell[] = [];
    for (const t of tasks) {
      for (const r of resources) {
        const amount = saved.get(cellKey(t.id, r.id));
        if (amount) cells.push({ taskId: t.id, resourceId: r.id, amount });
      }
    }
    return cells;
  }, [saved, tasks, resources]);

  const totals = useMemo(() => columnTotals(savedCells), [savedCells]);
  const counts = useMemo(() => assignedCountByTask(savedCells), [savedCells]);

  const setValue = (key: string, text: string) =>
    setValues((prev) => new Map(prev).set(key, text));

  /** 失焦提交：解析→驗證→PUT；amount=0 清空該格。失敗還原輸入框顯示。 */
  const commit = async (task: MatrixTask, resource: MatrixResource) => {
    const key = cellKey(task.id, resource.id);
    const prev = saved.get(key) ?? 0;
    const raw = (values.get(key) ?? "").trim();
    const amount = raw === "" ? 0 : Number(raw);

    const revert = () =>
      setValue(key, prev === 0 ? "" : String(prev));

    if (!Number.isFinite(amount) || amount < 0) {
      alert("工時／數量必須是大於等於 0 的數字");
      revert();
      return;
    }
    if (amount === prev) {
      // 沒變更，只把顯示正規化（例如把 "08" 或多餘空白收斂）
      setValue(key, amount === 0 ? "" : String(amount));
      return;
    }

    setBusyCell(key);
    try {
      const res = await fetch("/api/assignments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: task.id,
          resourceId: resource.id,
          amount,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        alert(data?.error ?? "儲存分派失敗");
        revert();
        return;
      }
      setSaved((prevMap) => {
        const next = new Map(prevMap);
        if (amount === 0) next.delete(key);
        else next.set(key, amount);
        return next;
      });
      setValue(key, amount === 0 ? "" : String(amount));
    } finally {
      setBusyCell(null);
    }
  };

  if (resources.length === 0 || tasks.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-200 px-4 py-6 text-sm text-zinc-400 dark:border-zinc-800">
        {resources.length === 0 && tasks.length === 0
          ? "請先在上方建立資源、並在 WBS 樹中建立任務，才能進行分派"
          : resources.length === 0
            ? "還沒有資源，請先在上方「資源」區塊建立人力／機具／材料"
            : "還沒有任務，請先在 WBS 樹中的工作包底下建立任務"}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-800">
            <th
              className={`${STICKY_CELL} px-3 py-2 text-left font-medium text-zinc-500`}
            >
              任務＼資源
            </th>
            {resources.map((r) => (
              <th
                key={r.id}
                className="min-w-[6rem] px-3 py-2 text-center align-bottom font-medium"
              >
                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      RESOURCE_TYPE_BADGE_CLASS[r.type as ResourceType] ??
                      RESOURCE_TYPE_BADGE_CLASS.human
                    }`}
                  >
                    {RESOURCE_TYPE_LABELS[r.type as ResourceType] ?? r.type}
                  </span>
                  <span className="text-zinc-800 dark:text-zinc-200">
                    {r.name}
                  </span>
                  <span className="text-xs font-normal text-zinc-400">
                    （{r.unit}）
                  </span>
                </div>
              </th>
            ))}
            <th className="min-w-[4rem] px-3 py-2 text-center font-medium text-zinc-500">
              已分派
            </th>
          </tr>
        </thead>

        <tbody>
          {groups.map((group) => (
            <GroupRows
              key={group.id}
              group={group}
              resources={resources}
              values={values}
              counts={counts}
              busyCell={busyCell}
              onChange={setValue}
              onCommit={commit}
            />
          ))}
        </tbody>

        <tfoot>
          <tr className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
            <td
              className={`${STICKY_CELL} bg-zinc-50 px-3 py-2 font-medium text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300`}
            >
              欄小計
            </td>
            {resources.map((r) => {
              const total = totals.get(r.id) ?? 0;
              return (
                <td
                  key={r.id}
                  className="px-3 py-2 text-center font-mono text-xs text-zinc-600 dark:text-zinc-300"
                >
                  {total > 0 ? `${total.toLocaleString("zh-TW")} ${r.unit}` : "—"}
                </td>
              );
            })}
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function GroupRows({
  group,
  resources,
  values,
  counts,
  busyCell,
  onChange,
  onCommit,
}: {
  group: MatrixGroup;
  resources: MatrixResource[];
  values: Map<string, string>;
  counts: Map<string, number>;
  busyCell: string | null;
  onChange: (key: string, text: string) => void;
  onCommit: (task: MatrixTask, resource: MatrixResource) => void;
}) {
  const span = resources.length + 2; // 任務名 + 資源欄 + 已分派

  return (
    <>
      <tr className="bg-zinc-50 dark:bg-zinc-900/60">
        <td
          colSpan={span}
          className="sticky left-0 px-3 py-1.5 text-xs font-medium text-zinc-500"
        >
          <span className="font-mono text-zinc-400">{group.code}</span>{" "}
          {group.name}
          <span className="ml-2 text-zinc-400">（{group.tasks.length} 個任務）</span>
        </td>
      </tr>
      {group.tasks.map((task) => (
        <tr
          key={task.id}
          className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
        >
          <td
            className={`${STICKY_CELL} px-3 py-1.5 text-zinc-800 dark:text-zinc-200`}
          >
            {task.name}
          </td>
          {resources.map((resource) => {
            const key = cellKey(task.id, resource.id);
            return (
              <td key={resource.id} className="px-1 py-1 text-center">
                <input
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  disabled={busyCell === key}
                  value={values.get(key) ?? ""}
                  onChange={(e) => onChange(key, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onBlur={() => onCommit(task, resource)}
                  className="w-16 rounded border border-transparent bg-transparent px-1 py-0.5 text-center text-sm hover:border-zinc-200 focus:border-zinc-400 focus:outline-none disabled:opacity-50 dark:hover:border-zinc-700 dark:focus:border-zinc-500"
                  placeholder="—"
                />
              </td>
            );
          })}
          <td className="px-3 py-1.5 text-center text-xs text-zinc-400">
            {counts.get(task.id) ?? 0}
          </td>
        </tr>
      ))}
    </>
  );
}
