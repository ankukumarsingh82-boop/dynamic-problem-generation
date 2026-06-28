import { head, put } from "@vercel/blob";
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
    contentType: "application/json",
  });
}

export async function blobGetWorksheet(id: string): Promise<WorksheetDocument | null> {
  try {
    const meta = await head(pathname(id));
    const res = await fetch(meta.url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as WorksheetDocument;
  } catch {
    return null;
  }
}
