"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Difficulty } from "@/generation/types";
import type { CatalogChapter } from "@/lib/quick-worksheet/types";
import type { ClassOption, QuickWorksheetCounts } from "@/lib/quick-worksheet/types";
import { DifficultyPicker } from "@/components/generate/DifficultyPicker";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { ChapterMultiSelect } from "@/components/quick-worksheet/ChapterMultiSelect";
import { ClassSelectRow } from "@/components/quick-worksheet/ClassSelectRow";
import { QuestionTypeCounts } from "@/components/quick-worksheet/QuestionTypeCounts";

const DEFAULT_COUNTS: QuickWorksheetCounts = {
  mcq: 5,
  short_answer: 3,
  long_answer: 2,
  case_study: 0,
};

export default function QuickWorksheetPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [chapters, setChapters] = useState<CatalogChapter[]>([]);
  const [classLevel, setClassLevel] = useState("8");
  const [chapterIds, setChapterIds] = useState<string[]>([]);
  const [counts, setCounts] = useState<QuickWorksheetCounts>(DEFAULT_COUNTS);
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const loadChapters = useCallback(async (level: string) => {
    try {
      const res = await fetch(`/api/quick-worksheet/chapters?classLevel=${level}`);
      const data = (await res.json()) as {
        classes?: ClassOption[];
        chapters?: CatalogChapter[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Failed to load chapters");
      setClasses(data.classes ?? []);
      setChapters(data.chapters ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load catalog");
    }
  }, []);

  useEffect(() => {
    void loadChapters(classLevel);
  }, [classLevel, loadChapters]);

  const total =
    counts.mcq + counts.short_answer + counts.long_answer + counts.case_study;

  const canGenerate = chapterIds.length > 0 && total > 0 && !loading;

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setStatus("Searching Knowledge Base and assembling your worksheet…");
    try {
      const res = await fetch("/api/quick-worksheet/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classLevel,
          chapterIds,
          counts,
          difficulty,
        }),
      });
      const data = (await res.json()) as {
        worksheetId?: string;
        warnings?: string[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      if (data.warnings?.length) {
        sessionStorage.setItem(
          "quickWorksheetWarnings",
          JSON.stringify(data.warnings)
        );
      }
      router.push(`/teacher/worksheet/${data.worksheetId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TeacherShell
      title="Quick Worksheet Generator"
      subtitle="Pick class and chapters, set question counts — pull from KB with smart topic matching."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <ClassSelectRow
          classes={classes.length ? classes : [{ level: "8", enabled: true, label: "Class 8" }]}
          value={classLevel}
          onChange={setClassLevel}
        />

        {chapters.length > 0 && (
          <ChapterMultiSelect
            chapters={chapters}
            selectedIds={chapterIds}
            onChange={setChapterIds}
          />
        )}

        <QuestionTypeCounts counts={counts} onChange={setCounts} />
        <DifficultyPicker value={difficulty} onChange={setDifficulty} />

        <button
          type="button"
          disabled={!canGenerate}
          onClick={() => void handleGenerate()}
          className="w-full rounded-full bg-brand py-3.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Generating…" : "Generate Test"}
        </button>

        {status && loading && (
          <p className="text-center text-sm text-slate-500">{status}</p>
        )}
      </section>
    </TeacherShell>
  );
}
