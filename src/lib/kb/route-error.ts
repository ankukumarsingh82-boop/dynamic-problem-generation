import { NextResponse } from "next/server";
import { KbApiError } from "@/lib/kb/client";

function kbUpstreamHint(): string {
  const base = process.env.KB_API_BASE_URL?.replace(/\/$/, "") ?? "";
  if (!base) {
    return "Set KB_API_BASE_URL and KB_API_KEY in Vercel project settings (Production).";
  }
  if (/localhost|127\.0\.0\.1/i.test(base)) {
    return `KB_API_BASE_URL points to ${base} — Vercel cannot reach your local machine. Use the hosted KB API URL (e.g. https://kb-phase1-api-4378.azurewebsites.net).`;
  }
  if (process.env.VERCEL) {
    return `The Curriculum KB API at ${base} returned a server error. Its database may be down — check Azure App Service / kb_postgres health, or try again in a few minutes.`;
  }
  return "KB API database error — ensure kb_postgres is running (docker compose -f infra/docker-compose.yml up -d postgres) and restart kb_api.";
}

export function kbRouteError(err: unknown): NextResponse {
  if (err instanceof KbApiError) {
    const message =
      err.message === "Internal Server Error" ? kbUpstreamHint() : err.message;
    return NextResponse.json({ error: message }, { status: err.status });
  }
  if (err instanceof Error) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
  console.error("KB route error:", err);
  return NextResponse.json({ error: "KB request failed" }, { status: 500 });
}
