import { NextRequest, NextResponse } from "next/server";
import { listDrafts, updateDraftStatus } from "@/lib/db/generation-store";

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status") as
    | "PENDING"
    | "APPROVED"
    | "REJECTED"
    | null;
  const drafts = await listDrafts(status ?? undefined);
  return NextResponse.json({ drafts });
}

export async function PATCH(request: NextRequest) {
  const body = (await request.json()) as {
    id: string;
    status: "APPROVED" | "REJECTED" | "PENDING";
    teacherNotes?: string;
    body?: string;
  };

  if (!body.id || !body.status) {
    return NextResponse.json({ error: "id and status required" }, { status: 400 });
  }

  const updated = await updateDraftStatus(body.id, body.status, body.teacherNotes, body.body);
  return NextResponse.json({ draft: updated });
}
