import { NextRequest, NextResponse } from "next/server";
import {
  getAvailableClasses,
  getChaptersForClass,
} from "@/lib/quick-worksheet/chapter-catalog";

export async function GET(request: NextRequest) {
  const classLevel = request.nextUrl.searchParams.get("classLevel") ?? "8";
  const classes = getAvailableClasses();
  const chapters = getChaptersForClass(classLevel);

  return NextResponse.json({ classes, chapters, classLevel });
}
