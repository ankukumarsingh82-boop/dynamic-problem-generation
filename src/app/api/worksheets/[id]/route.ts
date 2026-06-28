import { NextResponse } from "next/server";
import { getWorksheet, updateWorksheet } from "@/lib/db/worksheet-store";
import type { WorksheetSection } from "@/types/worksheet";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const doc = await getWorksheet(id);
  if (!doc) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }
  return NextResponse.json(doc);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const existing = await getWorksheet(id);
  if (!existing) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  const body = (await req.json()) as {
    title?: string;
    instructions?: string;
    sections?: WorksheetSection[];
  };

  try {
    const updated = await updateWorksheet(id, {
      title: body.title,
      instructions: body.instructions,
      sections: body.sections,
    });
    return NextResponse.json(updated);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to update worksheet";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
