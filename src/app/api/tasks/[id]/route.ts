import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, toErrorResponse } from "@/lib/api-error";
import { isTaskStatus } from "@/lib/task-status";
import {
  assertDateOrder,
  parseDateInput,
  validatePredecessorIds,
} from "@/lib/task-service";

/** PATCH /api/tasks/[id] — 編輯任務（欄位皆可選；日期給空值代表清空） */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    const existing = await prisma.task.findUnique({
      where: { id },
      include: { wbsItem: { select: { projectId: true } } },
    });
    if (!existing) throw new ApiError(404, "找不到任務");

    const data: {
      name?: string;
      status?: string;
      startDate?: Date | null;
      endDate?: Date | null;
      notes?: string | null;
    } = {};

    if (body?.name !== undefined) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) throw new ApiError(400, "任務名稱不可為空");
      data.name = name;
    }
    if (body?.status !== undefined) {
      if (!isTaskStatus(body.status)) throw new ApiError(400, "無效的任務狀態");
      data.status = body.status;
    }
    if (body?.startDate !== undefined) {
      data.startDate = parseDateInput(body.startDate, "startDate");
    }
    if (body?.endDate !== undefined) {
      data.endDate = parseDateInput(body.endDate, "endDate");
    }
    // 日期順序要用「更新後的最終值」檢查（可能只改其中一邊）
    assertDateOrder(
      data.startDate !== undefined ? data.startDate : existing.startDate,
      data.endDate !== undefined ? data.endDate : existing.endDate
    );
    if (body?.notes !== undefined) {
      data.notes =
        typeof body.notes === "string" && body.notes.trim()
          ? body.notes.trim()
          : null;
    }

    let predecessorsUpdate;
    if (body?.predecessorIds !== undefined) {
      const ids = await validatePredecessorIds(
        existing.wbsItem.projectId,
        id,
        Array.isArray(body.predecessorIds) ? body.predecessorIds : []
      );
      predecessorsUpdate = { set: ids.map((pid) => ({ id: pid })) };
    }

    if (Object.keys(data).length === 0 && !predecessorsUpdate) {
      throw new ApiError(400, "沒有可更新的欄位");
    }

    const updated = await prisma.task.update({
      where: { id },
      data: { ...data, predecessors: predecessorsUpdate },
      include: { predecessors: { select: { id: true, name: true } } },
    });
    return NextResponse.json(updated);
  } catch (error) {
    return toErrorResponse(error);
  }
}

/** DELETE /api/tasks/[id] — 刪除任務（前置關聯由 join table 自動清除） */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "找不到任務");
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
