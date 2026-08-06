import { prisma } from "./prisma";
import { ApiError } from "./api-error";

export interface AssignmentCellInput {
  taskId: string;
  resourceId: string;
  amount: number;
}

/**
 * 驗證矩陣格輸入：taskId／resourceId 必填、amount 為 >= 0 的有限數字。
 * amount = 0 代表清空該格（呼叫端據此改成刪除）。驗證失敗丟 ApiError(400)。
 */
export function parseAssignmentInput(body: {
  taskId?: unknown;
  resourceId?: unknown;
  amount?: unknown;
}): AssignmentCellInput {
  const taskId = typeof body.taskId === "string" ? body.taskId : "";
  if (!taskId) throw new ApiError(400, "缺少 taskId");

  const resourceId = typeof body.resourceId === "string" ? body.resourceId : "";
  if (!resourceId) throw new ApiError(400, "缺少 resourceId");

  const amount = body.amount;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) {
    throw new ApiError(400, "工時／數量必須是大於等於 0 的數字");
  }

  return { taskId, resourceId, amount };
}

/**
 * 確認 task 與 resource 都存在、且屬於同一專案（沿用資源／任務的專案隔離慣例）。
 * 回傳共同的 projectId。
 */
export async function assertSameProject(
  taskId: string,
  resourceId: string
): Promise<string> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { wbsItem: { select: { projectId: true } } },
  });
  if (!task) throw new ApiError(404, "找不到任務");

  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    select: { projectId: true },
  });
  if (!resource) throw new ApiError(404, "找不到資源");

  if (task.wbsItem.projectId !== resource.projectId) {
    throw new ApiError(400, "任務與資源必須屬於同一個專案");
  }
  return resource.projectId;
}
