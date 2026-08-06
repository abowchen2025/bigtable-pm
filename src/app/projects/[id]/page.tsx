import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { buildWbsTree, WBS_ITEM_INCLUDE, type WbsTreeNode } from "@/lib/wbs-tree";
import { WbsTree } from "@/components/wbs/WbsTree";
import { ResourcePanel } from "@/components/resources/ResourcePanel";
import {
  AssignmentMatrix,
  type MatrixGroup,
} from "@/components/assignments/AssignmentMatrix";

export const dynamic = "force-dynamic";

/**
 * 前序走訪 WBS 樹，攤平成矩陣的任務群組：只保留「本身掛有任務」的工作包，
 * 群組順序與樹的顯示順序一致（工作包編碼由上而下）。
 */
function flattenGroups(nodes: WbsTreeNode[]): MatrixGroup[] {
  const groups: MatrixGroup[] = [];
  const walk = (list: WbsTreeNode[]) => {
    for (const node of list) {
      if (node.tasks.length > 0) {
        groups.push({
          id: node.id,
          code: node.code,
          name: node.name,
          tasks: node.tasks.map((t) => ({ id: t.id, name: t.name })),
        });
      }
      walk(node.children);
    }
  };
  walk(nodes);
  return groups;
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) notFound();

  const items = await prisma.wbsItem.findMany({
    where: { projectId: id },
    include: WBS_ITEM_INCLUDE,
  });

  const resources = await prisma.resource.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "asc" },
  });

  // 分派格：經 task→wbsItem 關聯過濾出本專案的所有格值
  const assignments = await prisma.assignment.findMany({
    where: { task: { wbsItem: { projectId: id } } },
    select: { taskId: true, resourceId: true, amount: true },
  });

  const tree = buildWbsTree(items);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-600">
        ← 專案列表
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        {project.name}
      </h1>
      <p className="mt-1 text-sm text-zinc-500">WBS 工作分解結構</p>

      <div className="mt-6">
        <WbsTree projectId={id} initialTree={tree} />
      </div>

      <h2 className="mt-10 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        資源
      </h2>
      <p className="mt-1 text-sm text-zinc-500">人力／機具／材料與單價設定</p>
      <div className="mt-4">
        <ResourcePanel
          projectId={id}
          initialResources={resources.map((r) => ({
            id: r.id,
            name: r.name,
            type: r.type,
            rateType: r.rateType,
            unit: r.unit,
            unitPrice: r.unitPrice,
            notes: r.notes,
          }))}
        />
      </div>

      <h2 className="mt-10 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        資源分派
      </h2>
      <p className="mt-1 text-sm text-zinc-500">
        任務 × 資源矩陣：工時制填每日工時、數量制填數量（清空格子＝取消分派）
      </p>
      <div className="mt-4">
        <AssignmentMatrix
          groups={flattenGroups(tree)}
          resources={resources.map((r) => ({
            id: r.id,
            name: r.name,
            type: r.type,
            rateType: r.rateType,
            unit: r.unit,
          }))}
          initialCells={assignments}
        />
      </div>
    </main>
  );
}
