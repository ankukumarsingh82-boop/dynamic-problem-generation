import { NextResponse } from "next/server";
import { KbApiError } from "@/lib/kb/client";

export function kbRouteError(err: unknown): NextResponse {
  if (err instanceof KbApiError) {
    const message =
      err.message === "Internal Server Error"
        ? "KB API database error — ensure kb_postgres is running (docker compose -f infra/docker-compose.yml up -d postgres) and restart kb_api."
        : err.message;
    return NextResponse.json({ error: message }, { status: err.status });
  }
  if (err instanceof Error) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
  console.error("KB route error:", err);
  return NextResponse.json({ error: "KB request failed" }, { status: 500 });
}
