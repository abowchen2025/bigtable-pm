import { defineConfig } from "prisma/config";

// Prisma 7 起，連線 URL 不放 schema.prisma，改由此設定檔提供（給 CLI / migrate 用）
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: "file:./prisma/dev.db",
  },
});
