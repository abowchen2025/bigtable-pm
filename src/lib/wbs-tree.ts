import type { Task, WbsItem } from "@/generated/prisma/client";

/** 任務在前端使用的形狀：日期統一轉成 YYYY-MM-DD 字串，跨 RSC／API 邊界一致 */
export interface TaskNode {
  id: string;
  name: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
  notes: string | null;
  sortOrder: number;
  predecessors: { id: string; name: string }[];
}

export interface WbsTreeNode {
  id: string;
  code: string;
  name: string;
  deliverable: string | null;
  sortOrder: number;
  tasks: TaskNode[];
  children: WbsTreeNode[];
}

type TaskWithPredecessors = Task & {
  predecessors: { id: string; name: string }[];
};

type WbsItemWithTasks = WbsItem & { tasks: TaskWithPredecessors[] };

const toDateString = (d: Date | null) =>
  d ? d.toISOString().slice(0, 10) : null;

function toTaskNode(task: TaskWithPredecessors): TaskNode {
  return {
    id: task.id,
    name: task.name,
    status: task.status,
    startDate: toDateString(task.startDate),
    endDate: toDateString(task.endDate),
    notes: task.notes,
    sortOrder: task.sortOrder,
    predecessors: task.predecessors.map((p) => ({ id: p.id, name: p.name })),
  };
}

/** 把扁平的 WbsItem（含任務）清單組成巢狀樹（同層依 sortOrder 排序） */
export function buildWbsTree(items: WbsItemWithTasks[]): WbsTreeNode[] {
  const nodes = new Map<string, WbsTreeNode>();
  for (const item of items) {
    nodes.set(item.id, {
      id: item.id,
      code: item.code,
      name: item.name,
      deliverable: item.deliverable,
      sortOrder: item.sortOrder,
      tasks: item.tasks
        .map(toTaskNode)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)),
      children: [],
    });
  }

  const roots: WbsTreeNode[] = [];
  for (const item of items) {
    const node = nodes.get(item.id)!;
    const parent = item.parentId ? nodes.get(item.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRecursive = (list: WbsTreeNode[]) => {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
    list.forEach((n) => sortRecursive(n.children));
  };
  sortRecursive(roots);
  return roots;
}

/** Prisma include 參數：查 WBS 樹時一律帶任務與前置任務 */
export const WBS_ITEM_INCLUDE = {
  tasks: { include: { predecessors: { select: { id: true, name: true } } } },
} as const;
