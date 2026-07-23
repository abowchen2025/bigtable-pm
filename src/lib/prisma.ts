import { PrismaClient } from "@prisma/client";

// dev 模式 hot-reload 會重複執行 module，用 globalThis 快取避免建立多個連線
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
