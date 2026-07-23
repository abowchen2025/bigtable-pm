import { prisma } from "./prisma";
import { ApiError } from "./api-error";
import { createsCycle } from "./task-graph";

/** 解析 "YYYY-MM-DD" 日期輸入；空值回傳 null（代表清空欄位） */
export function parseDateInput(value: unknown, field: string): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `${field} 格式須為 YYYY-MM-DD`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `${field} 不是有效日期`);
  }
  return date;
}

export function assertDateOrder(start: Date | null, end: Date | null) {
  if (start && end && end < start) {
    throw new ApiError(400, "結束日不可早於開始日");
  }
}

/**
 * 驗證前置任務清單：必須存在、屬於同一專案、不含自己、不造成循環依賴。
 * 回傳去重後的 id 清單。taskId 為 null 表示新建任務（還沒有人依賴它，不可能成環）。
 */
export async function validatePredecessorIds(
  projectId: string,
  taskId: string | null,
  predecessorIds: string[]
): Promise<string[]> {
  const ids = [...new Set(predecessorIds)];
  if (taskId && ids.includes(taskId)) {
    throw new ApiError(400, "前置任務不能是任務自己");
  }
  if (ids.length === 0) return [];

  const preds = await prisma.task.findMany({
    where: { id: { in: ids } },
    select: { id: true, wbsItem: { select: { projectId: true } } },
  });
  if (preds.length !== ids.length) {
    throw new ApiError(400, "指定的前置任務不存在");
  }
  if (preds.some((p) => p.wbsItem.projectId !== projectId)) {
    throw new ApiError(400, "前置任務必須屬於同一個專案");
  }

  if (taskId) {
    const all = await prisma.task.findMany({
      where: { wbsItem: { projectId } },
      select: { id: true, predecessors: { select: { id: true } } },
    });
    const edges = new Map(
      all.map((t) => [t.id, t.predecessors.map((p) => p.id)])
    );
    if (createsCycle(taskId, ids, edges)) {
      throw new ApiError(409, "此前置任務設定會造成循環依賴，已拒絕");
    }
  }
  return ids;
}
