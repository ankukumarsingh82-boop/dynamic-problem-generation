import { NextRequest, NextResponse } from "next/server";
import { listBooks, listBooksWithChapters } from "@/lib/kb/client";
import { kbRouteError } from "@/lib/kb/route-error";

export async function GET(request: NextRequest) {
  const verifiedOnly = request.nextUrl.searchParams.get("verifiedOnly") === "true";

  try {
    if (verifiedOnly) {
      const books = await listBooks({ verifiedOnly: true });
      return NextResponse.json({ books });
    }
    const books = await listBooksWithChapters();
    return NextResponse.json({ books });
  } catch (err) {
    return kbRouteError(err);
  }
}
