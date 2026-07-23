import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, toErrorResponse } from "@/lib/api-error";
import { parseResourceInput } from "@/lib/resource-service";

/**
 * PATCH /api/resources/[id] — 編輯資源（欄位皆可選）
 * 做法：既有值 merge 進 body 後整包重新驗證，確保最終狀態一致
 * （例如只把 rateType 改成 per_unit 時，unit 不能還是空的）
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "找不到資源");

    const input = parseResourceInput({
      name: body?.name !== undefined ? body.name : existing.name,
      type: body?.type !== undefined ? body.type : existing.type,
      rateType: body?.rateType !== undefined ? body.rateType : existing.rateType,
      unit: body?.unit !== undefined ? body.unit : existing.unit,
      unitPrice:
        body?.unitPrice !== undefined ? body.unitPrice : existing.unitPrice,
      notes: body?.notes !== undefined ? body.notes : existing.notes,
    });

    const updated = await prisma.resource.update({ where: { id }, data: input });
    return NextResponse.json(updated);
  } catch (error) {
    return toErrorResponse(error);
  }
}

/** DELETE /api/resources/[id] — 刪除資源 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "找不到資源");
    await prisma.resource.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
