import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { NewProjectForm } from "@/components/NewProjectForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { wbsItems: true } } },
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        雲端專案管理主控台
      </h1>
      <p className="mt-0.5 text-sm text-zinc-400">Big Table Project Space</p>
      <p className="mt-4 text-sm text-zinc-500">
        選擇專案進入 WBS 編輯，或建立新專案
      </p>

      <ul className="mt-8 divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {projects.length === 0 && (
          <li className="px-4 py-6 text-sm text-zinc-400">
            還沒有專案，先在下方建立一個
          </li>
        )}
        {projects.map((project) => (
          <li key={project.id}>
            <Link
              href={`/projects/${project.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {project.name}
              </span>
              <span className="text-xs text-zinc-400">
                {project._count.wbsItems} 個工作包
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <NewProjectForm />
      </div>
    </main>
  );
}
