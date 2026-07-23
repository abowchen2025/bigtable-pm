import type { WbsItem } from "@/generated/prisma/client";

export interface WbsTreeNode {
  id: string;
  code: string;
  name: string;
  deliverable: string | null;
  sortOrder: number;
  children: WbsTreeNode[];
}

/** 把扁平的 WbsItem 清單組成巢狀樹（同層依 sortOrder 排序） */
export function buildWbsTree(items: WbsItem[]): WbsTreeNode[] {
  const nodes = new Map<string, WbsTreeNode>();
  for (const item of items) {
    nodes.set(item.id, {
      id: item.id,
      code: item.code,
      name: item.name,
      deliverable: item.deliverable,
      sortOrder: item.sortOrder,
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
