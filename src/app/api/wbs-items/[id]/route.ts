import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recomputeWbsCodesInTx } from "@/lib/wbs-service";

/** PATCH /api/wbs-items/[id] — 編輯名稱／產出（不影響編碼） */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);

  const data: { name?: string; deliverable?: string | null } = {};
  if (body?.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json({ error: "工作包名稱不可為空" }, { status: 400 });
    }
    data.name = name;
  }
  if (body?.deliverable !== undefined) {
    data.deliverable =
      typeof body.deliverable === "string" && body.deliverable.trim()
        ? body.deliverable.trim()
        : null;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "沒有可更新的欄位" }, { status: 400 });
  }

  const existing = await prisma.wbsItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "找不到工作包" }, { status: 404 });
  }
  const updated = await prisma.wbsItem.update({ where: { id }, data });
  return NextResponse.json(updated);
}

/** DELETE /api/wbs-items/[id] — 刪除工作包（含整個子樹），刪後重算編碼 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const target = await prisma.wbsItem.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "找不到工作包" }, { status: 404 });
  }

  const deletedCount = await prisma.$transaction(async (tx) => {
    // 明確收集子樹一併刪除（不只依賴 DB 的 onDelete: Cascade，行為可預期且可回報數量）
    const all = await tx.wbsItem.findMany({
      where: { projectId: target.projectId },
      select: { id: true, parentId: true },
    });
    const childrenOf = new Map<string | null, string[]>();
    for (const item of all) {
      const key = item.parentId ?? null;
      childrenOf.set(key, [...(childrenOf.get(key) ?? []), item.id]);
    }
    const toDelete: string[] = [];
    const stack = [id];
    while (stack.length > 0) {
      const current = stack.pop()!;
      toDelete.push(current);
      stack.push(...(childrenOf.get(current) ?? []));
    }

    await tx.wbsItem.deleteMany({ where: { id: { in: toDelete } } });
    await recomputeWbsCodesInTx(tx, target.projectId);
    return toDelete.length;
  });

  return NextResponse.json({ deletedCount });
}
