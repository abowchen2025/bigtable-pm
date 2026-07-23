import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildWbsTree, WBS_ITEM_INCLUDE } from "@/lib/wbs-tree";

/** GET /api/projects/[id]/wbs — 該專案完整 WBS 樹（含任務，巢狀 JSON） */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) {
    return NextResponse.json({ error: "找不到專案" }, { status: 404 });
  }
  const items = await prisma.wbsItem.findMany({
    where: { projectId: id },
    include: WBS_ITEM_INCLUDE,
  });
  return NextResponse.json({ project, tree: buildWbsTree(items) });
}
