import { NextRequest, NextResponse } from "next/server";
import { listPhysicsDrafts, updatePhysicsDraftStatus } from "@/lib/physics/store";

export async function GET(request: NextRequest) {
  try {
    const status = (request.nextUrl.searchParams.get("status") ?? "PENDING") as
      | "PENDING"
      | "APPROVED"
      | "REJECTED";
    const drafts = await listPhysicsDrafts(status);
    return NextResponse.json({ drafts });
  } catch (error) {
    console.error("Failed to list physics drafts:", error);
    return NextResponse.json({ drafts: [] });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: string; status?: "APPROVED" | "REJECTED" };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "id and status required" }, { status: 400 });
    }
    await updatePhysicsDraftStatus(body.id, body.status);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update draft";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
