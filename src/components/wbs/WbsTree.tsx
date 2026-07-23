"use client";

import { useState } from "react";
import type { TaskNode, WbsTreeNode } from "@/lib/wbs-tree";
import { WbsTreeRow } from "./WbsTreeNode";
import { WbsItemForm } from "./WbsItemForm";
import type { TaskFormValues, TaskOption } from "./TaskForm";

export type FormState =
  | { mode: "create"; parentId: string | null }
  | { mode: "edit"; id: string }
  | { mode: "create-task"; wbsItemId: string }
  | { mode: "edit-task"; id: string }
  | null;

function countDescendants(node: WbsTreeNode): number {
  return node.children.reduce(
    (sum, child) => sum + 1 + countDescendants(child),
    0
  );
}

/** 走訪整棵樹，收集所有任務當前置任務的選項（標籤帶工作包編碼） */
function collectTaskOptions(tree: WbsTreeNode[]): TaskOption[] {
  const options: TaskOption[] = [];
  const walk = (nodes: WbsTreeNode[]) => {
    for (const node of nodes) {
      for (const task of node.tasks) {
        options.push({ id: task.id, label: `${node.code}｜${task.name}` });
      }
      walk(node.children);
    }
  };
  walk(tree);
  return options;
}

/** 表單值 → API body（前置任務 Phase 1 單選，包成陣列送出） */
const toTaskBody = (values: TaskFormValues) => ({
  name: values.name,
  status: values.status,
  startDate: values.startDate || null,
  endDate: values.endDate || null,
  notes: values.notes,
  predecessorIds: values.predecessorId ? [values.predecessorId] : [],
});

export function WbsTree({
  projectId,
  initialTree,
}: {
  projectId: string;
  initialTree: WbsTreeNode[];
}) {
  const [tree, setTree] = useState(initialTree);
  // 記「收合中」的節點（而非展開中），這樣新增的節點天生就是展開狀態
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);

  const allTaskOptions = collectTaskOptions(tree);

  const refresh = async () => {
    const res = await fetch(`/api/projects/${projectId}/wbs`);
    if (res.ok) {
      const data = await res.json();
      setTree(data.tree);
    }
  };

  /** 共用的 mutation 流程：成功關表單＋重抓資料，失敗 alert 後端訊息 */
  const mutate = async (
    url: string,
    method: string,
    body: unknown,
    failMessage: string
  ) => {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error ?? failMessage);
        return;
      }
      setForm(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  /** 收合中的節點要先展開，插入的表單才看得到 */
  const expand = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const startAddChild = (parentId: string | null) => {
    setForm({ mode: "create", parentId });
    if (parentId) expand(parentId);
  };

  const startAddTask = (wbsItemId: string) => {
    setForm({ mode: "create-task", wbsItemId });
    expand(wbsItemId);
  };

  const deleteItem = async (node: WbsTreeNode) => {
    const count = countDescendants(node);
    const message =
      count > 0
        ? `確定刪除「${node.code} ${node.name}」？將連同 ${count} 個子項（含其任務）一併刪除。`
        : `確定刪除「${node.code} ${node.name}」？`;
    if (!window.confirm(message)) return;
    await mutate(`/api/wbs-items/${node.id}`, "DELETE", undefined, "刪除失敗");
  };

  const deleteTask = async (task: TaskNode) => {
    if (!window.confirm(`確定刪除任務「${task.name}」？`)) return;
    await mutate(`/api/tasks/${task.id}`, "DELETE", undefined, "刪除失敗");
  };

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800">
      {tree.length === 0 && form?.mode !== "create" && (
        <p className="px-4 py-6 text-sm text-zinc-400">
          還沒有工作包，點下方「＋ 新增工作包」開始拆解
        </p>
      )}

      {tree.map((node) => (
        <WbsTreeRow
          key={node.id}
          node={node}
          depth={0}
          collapsed={collapsed}
          form={form}
          busy={busy}
          allTaskOptions={allTaskOptions}
          onToggle={toggle}
          onStartAddChild={startAddChild}
          onStartEdit={(id) => setForm({ mode: "edit", id })}
          onStartAddTask={startAddTask}
          onStartEditTask={(id) => setForm({ mode: "edit-task", id })}
          onCancelForm={() => setForm(null)}
          onCreate={(parentId, name, deliverable) =>
            mutate(
              "/api/wbs-items",
              "POST",
              { projectId, parentId, name, deliverable },
              "新增失敗"
            )
          }
          onUpdate={(id, name, deliverable) =>
            mutate(`/api/wbs-items/${id}`, "PATCH", { name, deliverable }, "更新失敗")
          }
          onDelete={deleteItem}
          onCreateTask={(wbsItemId, values) =>
            mutate(
              "/api/tasks",
              "POST",
              { wbsItemId, ...toTaskBody(values) },
              "新增任務失敗"
            )
          }
          onUpdateTask={(id, values) =>
            mutate(`/api/tasks/${id}`, "PATCH", toTaskBody(values), "更新任務失敗")
          }
          onDeleteTask={deleteTask}
        />
      ))}

      {form?.mode === "create" && form.parentId === null && (
        <WbsItemForm
          depth={0}
          submitLabel="新增"
          busy={busy}
          onSubmit={(name, deliverable) =>
            mutate(
              "/api/wbs-items",
              "POST",
              { projectId, parentId: null, name, deliverable },
              "新增失敗"
            )
          }
          onCancel={() => setForm(null)}
        />
      )}

      <div className="px-2 py-2">
        <button
          onClick={() => startAddChild(null)}
          className="rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          ＋ 新增工作包
        </button>
      </div>
    </div>
  );
}
