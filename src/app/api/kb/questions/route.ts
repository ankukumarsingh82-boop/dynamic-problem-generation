import { NextRequest, NextResponse } from "next/server";
import { filterQuestions, listQuestions } from "@/lib/kb/client";
import { kbRouteError } from "@/lib/kb/route-error";

function parseOptionalInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? undefined : n;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const documentId = searchParams.get("documentId");
  if (!documentId) {
    return NextResponse.json({ error: "documentId is required" }, { status: 400 });
  }

  const difficulty = searchParams.get("difficulty") ?? "MIXED";
  const questionType = searchParams.get("questionType") ?? "all";

  try {
    const questions = await listQuestions({
      documentId,
      chapterNumber: parseOptionalInt(searchParams.get("chapterNumber")),
      limit: parseOptionalInt(searchParams.get("limit")) ?? 50,
    });

    const filtered = filterQuestions(questions, difficulty, questionType);
    return NextResponse.json({ questions: filtered, total: filtered.length });
  } catch (err) {
    return kbRouteError(err);
  }
}
