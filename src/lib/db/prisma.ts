import path from "path";
import { PrismaClient } from "@prisma/client";

/** Canonical SQLite file: `<project>/prisma/dev.db`. */
export function resolveDatabaseUrl(): string {
  const defaultDb = path.join(process.cwd(), "prisma", "dev.db");
  const envUrl = process.env.DATABASE_URL?.trim();
  if (!envUrl) {
    return `file:${defaultDb}`;
  }

  if (!envUrl.startsWith("file:")) {
    return envUrl;
  }

  const filePath = envUrl.slice("file:".length);
  if (path.isAbsolute(filePath)) {
    return envUrl;
  }

  const normalized = filePath.replace(/^\.\//, "");
  // Prisma CLI resolves `file:./dev.db` relative to prisma/schema.prisma.
  // Legacy `file:./prisma/dev.db` incorrectly created prisma/prisma/dev.db.
  if (normalized === "dev.db" || normalized === "prisma/dev.db") {
    return `file:${defaultDb}`;
  }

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
