import { get, put } from "@vercel/blob";
import type { WorksheetDocument } from "@/types/worksheet";

function pathname(id: string): string {
  return `worksheets/${id}.json`;
}

export function isBlobPersistEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export async function blobSaveWorksheet(doc: WorksheetDocument): Promise<void> {
  await put(pathname(doc.id), JSON.stringify(doc), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

export async function blobGetWorksheet(id: string): Promise<WorksheetDocument | null> {
  try {
    const result = await get(pathname(id), { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    const text = await new Response(result.stream).text();
    return JSON.parse(text) as WorksheetDocument;
  } catch {
    return null;
  }
}
