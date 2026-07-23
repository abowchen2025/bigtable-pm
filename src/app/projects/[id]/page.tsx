import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { buildWbsTree, WBS_ITEM_INCLUDE } from "@/lib/wbs-tree";
import { WbsTree } from "@/components/wbs/WbsTree";

export const dynamic = "force-dynamic";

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
        <WbsTree projectId={id} initialTree={buildWbsTree(items)} />
      </div>
    </main>
  );
}
