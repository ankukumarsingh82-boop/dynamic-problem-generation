import { NextResponse } from "next/server";
import { createWorksheet } from "@/lib/db/worksheet-store";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      title?: string;
      classLevel?: string;
      subject?: string;
      instructions?: string;
      questions?: WorksheetQuestionSnapshot[];
    };

    if (!body.questions?.length) {
      return NextResponse.json({ error: "questions array is required" }, { status: 400 });
    }

    const doc = await createWorksheet({
      title: body.title,
      classLevel: body.classLevel,
      subject: body.subject,
      instructions: body.instructions,
      questions: body.questions,
    });

    return NextResponse.json({ id: doc.id });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to create worksheet";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
