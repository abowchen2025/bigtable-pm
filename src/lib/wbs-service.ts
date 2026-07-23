import type { Prisma } from "@/generated/prisma/client";
import { computeWbsCodes } from "./wbs-code";

/**
 * 在 transaction 內重算整個專案的階層編碼並批次更新。
 * 兩段式更新（先改成暫時碼再改成最終碼），避免中途撞到 @@unique([projectId, code])
 * ——例如刪除 1.1 後 1.2 要變 1.1，更新順序不對就會違反唯一約束。
 */
export async function recomputeWbsCodesInTx(
  tx: Prisma.TransactionClient,
  projectId: string
): Promise<void> {
  const items = await tx.wbsItem.findMany({
    where: { projectId },
    select: { id: true, parentId: true, sortOrder: true, code: true },
  });
  const codes = computeWbsCodes(items);
  const changed = items.filter((i) => codes.get(i.id) !== i.code);

  for (const i of changed) {
    await tx.wbsItem.update({
      where: { id: i.id },
      data: { code: `~${i.id}` }, // 暫時碼：以 id 保證唯一
    });
  }
  for (const i of changed) {
    await tx.wbsItem.update({
      where: { id: i.id },
      data: { code: codes.get(i.id)! },
    });
  }
}
