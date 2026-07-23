import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** GET /api/projects — 專案列表 */
export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { wbsItems: true } } },
  });
  return NextResponse.json(projects);
}

/** POST /api/projects — 建立專案（body: { name, description? }） */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "專案名稱不可為空" }, { status: 400 });
  }
  const description =
    typeof body?.description === "string" && body.description.trim()
      ? body.description.trim()
      : null;

  const project = await prisma.project.create({ data: { name, description } });
  return NextResponse.json(project, { status: 201 });
}
