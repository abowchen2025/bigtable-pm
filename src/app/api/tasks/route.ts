import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, toErrorResponse } from "@/lib/api-error";
import { isTaskStatus } from "@/lib/task-status";
import {
  assertDateOrder,
  parseDateInput,
  validatePredecessorIds,
} from "@/lib/task-service";

/**
 * POST /api/tasks — 新增任務
 * body: { wbsItemId, name, status?, startDate?, endDate?, notes?, predecessorIds? }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const wbsItemId = typeof body?.wbsItemId === "string" ? body.wbsItemId : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!wbsItemId) throw new ApiError(400, "缺少 wbsItemId");
    if (!name) throw new ApiError(400, "任務名稱不可為空");

    const status = body?.status ?? "not_started";
    if (!isTaskStatus(status)) throw new ApiError(400, "無效的任務狀態");

    const startDate = parseDateInput(body?.startDate, "startDate");
    const endDate = parseDateInput(body?.endDate, "endDate");
    assertDateOrder(startDate, endDate);

    const notes =
      typeof body?.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;

    const wbsItem = await prisma.wbsItem.findUnique({ where: { id: wbsItemId } });
    if (!wbsItem) throw new ApiError(404, "找不到工作包");

    const predecessorIds = await validatePredecessorIds(
      wbsItem.projectId,
      null,
      Array.isArray(body?.predecessorIds) ? body.predecessorIds : []
    );

    const siblings = await prisma.task.aggregate({
      where: { wbsItemId },
      _max: { sortOrder: true },
    });

    const created = await prisma.task.create({
      data: {
        wbsItemId,
        name,
        status,
        startDate,
        endDate,
        notes,
        sortOrder: (siblings._max.sortOrder ?? -1) + 1,
        predecessors: { connect: predecessorIds.map((id) => ({ id })) },
      },
      include: { predecessors: { select: { id: true, name: true } } },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
