import { listChapters } from "@/lib/kb/client";
import type { CatalogChapter } from "@/lib/quick-worksheet/types";

export interface KbBinding {
  documentId: string;
  chapterNumber: number;
}

/** Static bindings for ingested Class 8 books (document_id + chapter_number in Supabase). */
export const STATIC_KB_BINDINGS: Record<string, KbBinding> = {
  "square-and-cube": {
    documentId: "1e825e6a-cbd9-48f4-84b0-258e2c9a1041",
    chapterNumber: 1,
  },
  "power-play": {
    documentId: "4060798d-9813-4727-9221-f5aa27230c63",
    chapterNumber: 2,
  },
  "story-of-numbers": {
    documentId: "ef51842e-6ee5-4a46-a4b9-5c286384d8ea",
    chapterNumber: 1,
  },
  "quadrilaterals": {
    documentId: "1c1827fe-379a-4bd0-95ad-a0350180ce02",
    chapterNumber: 4,
  },
  "number-play": {
    documentId: "8d026e28-48a5-4543-a446-f357ea8ec874",
    chapterNumber: 5,
  },
  "we-distribute": {
    documentId: "06d9b3c3-f7f0-4de5-82a7-21d2573f2e57",
    chapterNumber: 6,
  },
};

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function getStaticKbBinding(catalogChapterId: string): KbBinding | undefined {
  return STATIC_KB_BINDINGS[catalogChapterId];
}

/** Resolve binding from DB chapter names when static map misses. */
export async function resolveKbBinding(chapter: CatalogChapter): Promise<KbBinding | undefined> {
  if (chapter.kbBinding) return chapter.kbBinding;
  const staticBinding = getStaticKbBinding(chapter.id);
  if (staticBinding) return staticBinding;

  const target = normalizeName(chapter.displayName);
  for (const binding of Object.values(STATIC_KB_BINDINGS)) {
    try {
      const chapters = await listChapters(binding.documentId, { includeEmpty: true });
      const match = chapters.find((c) => {
        const name = c.chapter_name ? normalizeName(c.chapter_name) : "";
        return name === target || name.includes(target) || target.includes(name);
      });
      if (match) {
        return { documentId: binding.documentId, chapterNumber: match.chapter_number };
      }
    } catch {
      // try next document
    }
  }
  return undefined;
}

export async function isChapterInKb(catalogChapterId: string): Promise<boolean> {
  return Boolean(getStaticKbBinding(catalogChapterId));
}
