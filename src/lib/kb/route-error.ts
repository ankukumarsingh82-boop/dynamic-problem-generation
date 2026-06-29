import { NextResponse } from "next/server";
import { KbApiError } from "@/lib/kb/kb-errors";

function kbConnectionHint(): string {
  if (!process.env.KB_DATABASE_URL?.trim()) {
    return "Set KB_DATABASE_URL in .env to your Supabase Session pooler connection string (Dashboard → Database).";
  }
  return "Could not reach the Curriculum KB database. Check KB_DATABASE_URL (use aws-1-ap-northeast-2.pooler.supabase.com:5432 for this project) and restart the dev server.";
}

export function kbRouteError(err: unknown): NextResponse {
  if (err instanceof KbApiError) {
    const message =
      err.message.includes("connect") ||
      err.message.includes("ECONNREFUSED") ||
      err.message.includes("certificate")
        ? kbConnectionHint()
        : err.message;
    return NextResponse.json({ error: message }, { status: err.status });
  }
  if (err instanceof Error) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
  console.error("KB route error:", err);
  return NextResponse.json({ error: "KB request failed" }, { status: 500 });
}
