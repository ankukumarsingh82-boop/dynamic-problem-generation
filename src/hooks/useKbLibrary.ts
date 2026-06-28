"use client";

import { useEffect, useState } from "react";
import type { KbBookWithChapters } from "@/lib/kb/client";

export function useKbLibrary() {
  const [books, setBooks] = useState<KbBookWithChapters[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/kb/library")
      .then(async (r) => {
        if (!r.ok) {
          const d = (await r.json()) as { error?: string };
          throw new Error(d.error ?? "Failed to load books");
        }
        return r.json();
      })
      .then((d: { books?: KbBookWithChapters[] }) => setBooks(d.books ?? []))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return { books, loading, error };
}
