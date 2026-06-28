import { NextResponse } from "next/server";
import { listBooksWithChapters } from "@/lib/kb/client";
import { kbRouteError } from "@/lib/kb/route-error";

export async function GET() {
  try {
    const books = await listBooksWithChapters();
    return NextResponse.json({ books });
  } catch (err) {
    return kbRouteError(err);
  }
}
