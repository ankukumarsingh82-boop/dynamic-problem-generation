import { NextResponse } from "next/server";
import { KbApiError } from "@/lib/kb/client";

export function kbRouteError(err: unknown): NextResponse {
  if (err instanceof KbApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  const message = err instanceof Error ? err.message : "Unknown error";
  return NextResponse.json({ error: message }, { status: 500 });
}
