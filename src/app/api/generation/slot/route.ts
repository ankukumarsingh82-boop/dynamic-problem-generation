import { NextRequest, NextResponse } from "next/server";
import { fillUnfilledSlots } from "@/generation/vedora/question-selector";
import type { BlueprintSlot } from "@/generation/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      documentId: string;
      chapterNumber: number;
      classLevel?: string;
      unfilledSlots: BlueprintSlot[];
    };

    const result = await fillUnfilledSlots(body);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Slot generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
