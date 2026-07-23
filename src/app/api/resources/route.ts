import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, toErrorResponse } from "@/lib/api-error";
import { parseResourceInput } from "@/lib/resource-service";

/**
 * POST /api/resources — 新增資源
 * body: { projectId, name, type, rateType, unit, unitPrice, notes? }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const projectId =
      typeof body?.projectId === "string" ? body.projectId : "";
    if (!projectId) throw new ApiError(400, "缺少 projectId");

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });
    if (!project) throw new ApiError(404, "找不到專案");

    const input = parseResourceInput(body ?? {});

    const created = await prisma.resource.create({
      data: { projectId, ...input },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
