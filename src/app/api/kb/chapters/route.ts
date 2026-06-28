import { NextRequest, NextResponse } from "next/server";
import { listChapters } from "@/lib/kb/client";
import { kbRouteError } from "@/lib/kb/route-error";

export async function GET(request: NextRequest) {
  const documentId = request.nextUrl.searchParams.get("documentId");
  if (!documentId) {
    return NextResponse.json({ error: "documentId is required" }, { status: 400 });
  }
  try {
    const includeEmpty = request.nextUrl.searchParams.get("includeEmpty") === "true";
    const chapters = await listChapters(documentId, { includeEmpty });
    return NextResponse.json({ chapters });
  } catch (err) {
    return kbRouteError(err);
  }
}
