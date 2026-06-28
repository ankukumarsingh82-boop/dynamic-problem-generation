import path from "path";
import { PrismaClient } from "@prisma/client";

/** Resolve SQLite path relative to project root — Next.js cwd can differ from repo root. */
export function resolveDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL;
  if (!envUrl) {
    return `file:${path.join(process.cwd(), "prisma", "dev.db")}`;
  }

  if (!envUrl.startsWith("file:")) {
    return envUrl;
  }

  const filePath = envUrl.slice("file:".length);
  if (path.isAbsolute(filePath)) {
    return envUrl;
  }

  const normalized = filePath.replace(/^\.\//, "");
  return `file:${path.join(process.cwd(), normalized)}`;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const url = resolveDatabaseUrl();
  return new PrismaClient({
    datasources: { db: { url } },
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
