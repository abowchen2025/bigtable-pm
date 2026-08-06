import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toErrorResponse } from "@/lib/api-error";
import {
  assertSameProject,
  parseAssignmentInput,
} from "@/lib/assignment-service";

/**
 * PUT /api/assignments — 設定矩陣單一格（upsert）
 * body: { taskId, resourceId, amount }
 * amount = 0 → 刪除該格（回 { deleted: true, taskId, resourceId }）；
 * amount > 0 → 依 (taskId, resourceId) 複合鍵 upsert，回該筆 Assignment。
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const input = parseAssignmentInput(body ?? {});
    await assertSameProject(input.taskId, input.resourceId);

    const key = { taskId: input.taskId, resourceId: input.resourceId };

    if (input.amount === 0) {
      // 清空格子：刪除既有紀錄（沒有也沒關係，維持冪等）
      await prisma.assignment.deleteMany({ where: key });
      return NextResponse.json({ deleted: true, ...key });
    }

    const saved = await prisma.assignment.upsert({
      where: { taskId_resourceId: key },
      create: { ...key, amount: input.amount },
      update: { amount: input.amount },
    });
    return NextResponse.json(saved);
  } catch (error) {
    return toErrorResponse(error);
  }
}
