/** SQLite file URLs are read-only on Vercel serverless — skip session persistence there. */
export function isDatabasePersistEnabled(): boolean {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (process.env.VERCEL) {
    return url.length > 0 && !url.startsWith("file:");
  }
  return true;
}
