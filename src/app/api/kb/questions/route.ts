import { NextRequest, NextResponse } from "next/server";
import { filterQuestions, listQuestions } from "@/lib/kb/client";
import { kbRouteError } from "@/lib/kb/route-error";

function parseOptionalInt(value: string | null): number | undefined {
  if (value == null || value === "") return undefined;
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? undefined : n;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const documentId = searchParams.get("documentId");
  if (!documentId) {
    return NextResponse.json({ error: "documentId is required" }, { status: 400 });
  }

  const difficulty = searchParams.get("difficulty");
  const questionType = searchParams.get("questionType");
  const isGenerationFilter = difficulty != null || questionType != null;

  try {
    const questions = await listQuestions({
      documentId,
      chapterNumber: parseOptionalInt(searchParams.get("chapterNumber")),
      exercise: searchParams.get("exercise") ?? undefined,
      questionFrom: parseOptionalInt(searchParams.get("questionFrom")),
      questionTo: parseOptionalInt(searchParams.get("questionTo")),
      pageNumber: parseOptionalInt(searchParams.get("pageNumber")),
      pageFrom: parseOptionalInt(searchParams.get("pageFrom")),
      pageTo: parseOptionalInt(searchParams.get("pageTo")),
      limit: parseOptionalInt(searchParams.get("limit")) ?? (isGenerationFilter ? 50 : undefined),
      offset: parseOptionalInt(searchParams.get("offset")),
    });

    if (isGenerationFilter) {
      const filtered = filterQuestions(
        questions,
        difficulty ?? "MIXED",
        questionType ?? "all"
      );
      return NextResponse.json({ questions: filtered, total: filtered.length });
    }

    return NextResponse.json({ questions });
  } catch (err) {
    return kbRouteError(err);
  }
}
