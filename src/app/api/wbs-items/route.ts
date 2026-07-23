import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeWbsCodes } from "@/lib/wbs-code";

/**
 * POST /api/wbs-items — 新增工作包
 * body: { projectId, parentId?, name, deliverable? }
 * 新節點一律附加在同層最後，既有編碼不會變，因此直接算出新節點的最終編碼即可。
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const projectId = typeof body?.projectId === "string" ? body.projectId : "";
  const parentId =
    typeof body?.parentId === "string" && body.parentId ? body.parentId : null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const deliverable =
    typeof body?.deliverable === "string" && body.deliverable.trim()
      ? body.deliverable.trim()
      : null;

  if (!projectId) {
    return NextResponse.json({ error: "缺少 projectId" }, { status: 400 });
  }
  if (!name) {
    return NextResponse.json({ error: "工作包名稱不可為空" }, { status: 400 });
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId } });
      if (!project) throw new ApiError(404, "找不到專案");

      if (parentId) {
        const parent = await tx.wbsItem.findUnique({ where: { id: parentId } });
        if (!parent || parent.projectId !== projectId) {
          throw new ApiError(400, "父工作包不存在或不屬於此專案");
        }
      }

      const siblings = await tx.wbsItem.aggregate({
        where: { projectId, parentId },
        _max: { sortOrder: true },
      });
      const sortOrder = (siblings._max.sortOrder ?? -1) + 1;

      const existing = await tx.wbsItem.findMany({
        where: { projectId },
        select: { id: true, parentId: true, sortOrder: true },
      });
      const codes = computeWbsCodes([
        ...existing,
        { id: "__new__", parentId, sortOrder },
      ]);

      return tx.wbsItem.create({
        data: {
          projectId,
          parentId,
          name,
          deliverable,
          sortOrder,
          code: codes.get("__new__")!,
        },
      });
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}
