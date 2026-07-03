import { NextRequest, NextResponse } from "next/server";
import { listDrafts, updateDraftStatus } from "@/lib/db/generation-store";

export async function GET(request: NextRequest) {
  try {
    const status = request.nextUrl.searchParams.get("status") as
      | "PENDING"
      | "APPROVED"
      | "REJECTED"
      | null;
    const drafts = await listDrafts(status ?? undefined);
    return NextResponse.json({ drafts });
  } catch (error) {
    console.error("Failed to list math drafts:", error);
    return NextResponse.json({ drafts: [] });
  }
}

export async function PATCH(request: NextRequest) {
  try {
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update draft";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
