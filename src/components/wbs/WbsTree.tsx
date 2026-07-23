"use client";

import { useState } from "react";
import type { WbsTreeNode } from "@/lib/wbs-tree";
import { WbsTreeRow } from "./WbsTreeNode";
import { WbsItemForm } from "./WbsItemForm";

export type FormState =
  | { mode: "create"; parentId: string | null }
  | { mode: "edit"; id: string }
  | null;

function countDescendants(node: WbsTreeNode): number {
  return node.children.reduce(
    (sum, child) => sum + 1 + countDescendants(child),
    0
  );
}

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

  const refresh = async () => {
    const res = await fetch(`/api/projects/${projectId}/wbs`);
    if (res.ok) {
      const data = await res.json();
      setTree(data.tree);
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

  const startAddChild = (parentId: string | null) => {
    setForm({ mode: "create", parentId });
    if (parentId) {
      // 收合中的節點按「＋子項」要先展開，表單才看得到
      setCollapsed((prev) => {
        const next = new Set(prev);
        next.delete(parentId);
        return next;
      });
    }
  };

  const createItem = async (
    parentId: string | null,
    name: string,
    deliverable: string
  ) => {
    setBusy(true);
    try {
      const res = await fetch("/api/wbs-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, parentId, name, deliverable }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error ?? "新增失敗");
        return;
      }
      setForm(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const updateItem = async (id: string, name: string, deliverable: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/wbs-items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, deliverable }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error ?? "更新失敗");
        return;
      }
      setForm(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const deleteItem = async (node: WbsTreeNode) => {
    const count = countDescendants(node);
    const message =
      count > 0
        ? `確定刪除「${node.code} ${node.name}」？將連同 ${count} 個子項一併刪除。`
        : `確定刪除「${node.code} ${node.name}」？`;
    if (!window.confirm(message)) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/wbs-items/${node.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error ?? "刪除失敗");
        return;
      }
      await refresh();
    } finally {
      setBusy(false);
    }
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
          onToggle={toggle}
          onStartAddChild={startAddChild}
          onStartEdit={(id) => setForm({ mode: "edit", id })}
          onCancelForm={() => setForm(null)}
          onCreate={createItem}
          onUpdate={updateItem}
          onDelete={deleteItem}
        />
      ))}

      {form?.mode === "create" && form.parentId === null && (
        <WbsItemForm
          depth={0}
          submitLabel="新增"
          busy={busy}
          onSubmit={(name, deliverable) => createItem(null, name, deliverable)}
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
