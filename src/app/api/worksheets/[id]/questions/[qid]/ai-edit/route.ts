import { NextResponse } from "next/server";
import {
  findQuestionInWorksheet,
  getWorksheet,
} from "@/lib/db/worksheet-store";
import { suggestAiEdit } from "@/lib/worksheet/ai-edit";
import { displayQuestionContent } from "@/types/worksheet";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; qid: string }> }
) {
  const { id, qid } = await params;
  const doc = await getWorksheet(id);
  if (!doc) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  const loc = findQuestionInWorksheet(doc, qid);
  if (!loc) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const item = doc.sections[loc.sectionIndex].questions[loc.questionIndex];
  const current = displayQuestionContent(item);

  const body = (await req.json()) as { instruction?: string };
  const result = await suggestAiEdit({
    current,
    instruction: body.instruction,
    worksheetTitle: doc.title,
  });

  return NextResponse.json(result);
}
