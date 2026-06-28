import { NextRequest, NextResponse } from "next/server";
import { buildGenerationContext } from "@/generation/retrieval/context-builder";
import { listQuestions } from "@/lib/kb/client";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      documentId: string;
      chapterNumber: number;
    };
    const ctx = await buildGenerationContext({
      documentId: body.documentId,
      chapterNumber: body.chapterNumber,
      referenceQuestions: await listQuestions({
        documentId: body.documentId,
        chapterNumber: body.chapterNumber,
        limit: 10,
      }),
    });
    return NextResponse.json({ context: ctx });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Preview failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
