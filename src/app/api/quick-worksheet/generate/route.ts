import { NextRequest, NextResponse } from "next/server";
import { buildQuickWorksheet } from "@/lib/quick-worksheet/build-worksheet";
import type { Difficulty } from "@/generation/types";
import type { QuickWorksheetRequest } from "@/lib/quick-worksheet/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<QuickWorksheetRequest>;

    if (!body.classLevel || !body.chapterIds?.length) {
      return NextResponse.json(
        { error: "classLevel and chapterIds are required" },
        { status: 400 }
      );
    }

    const req: QuickWorksheetRequest = {
      classLevel: String(body.classLevel),
      chapterIds: body.chapterIds,
      counts: {
        mcq: Number(body.counts?.mcq ?? 0),
        short_answer: Number(body.counts?.short_answer ?? 0),
        long_answer: Number(body.counts?.long_answer ?? 0),
        case_study: Number(body.counts?.case_study ?? 0),
      },
      difficulty: (body.difficulty ?? "MEDIUM") as Difficulty,
    };

    const result = await buildQuickWorksheet(req);
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/quick-worksheet/generate failed:", err);
    const message = err instanceof Error ? err.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
