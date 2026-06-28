import { NextRequest, NextResponse } from "next/server";
import { listExercises } from "@/lib/kb/client";
import { kbRouteError } from "@/lib/kb/route-error";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const documentId = searchParams.get("documentId");
  const chapterNumberRaw = searchParams.get("chapterNumber");

  if (!documentId) {
    return NextResponse.json({ error: "documentId is required" }, { status: 400 });
  }
  if (!chapterNumberRaw) {
    return NextResponse.json({ error: "chapterNumber is required" }, { status: 400 });
  }

  const chapterNumber = parseInt(chapterNumberRaw, 10);
  if (Number.isNaN(chapterNumber)) {
    return NextResponse.json({ error: "chapterNumber must be a number" }, { status: 400 });
  }

  try {
    const exercises = await listExercises(documentId, chapterNumber);
    return NextResponse.json({ exercises });
  } catch (err) {
    return kbRouteError(err);
  }
}
