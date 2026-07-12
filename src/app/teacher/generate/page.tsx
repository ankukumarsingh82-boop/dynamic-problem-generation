"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Difficulty, QuestionTypeFilter, UploadedReference } from "@/generation/types";
import { CountInput } from "@/components/generate/CountInput";
import {
  GenerationQueueDock,
  GenerationQueuePanel,
} from "@/components/generate/GenerationLivePanel";
import { GeneratedQuestionCard } from "@/components/generate/GeneratedQuestionCard";
import { MathDirectivePanel } from "@/components/generate/MathDirectivePanel";
import { MathRgdPanel } from "@/components/generate/MathRgdPanel";
import { ReferenceUpload } from "@/components/generate/ReferenceUpload";
import { UploadedReferenceList } from "@/components/generate/UploadedReferenceList";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { useGenerateQuestions } from "@/hooks/useGenerateQuestions";
import { fromMathGeneratedQuestion } from "@/lib/worksheet/normalize";
import type { MathTeacherDirective } from "@/lib/math/directive/types";
import type { MathRgdConfig } from "@/lib/math/rgd/types";

const MAX_PINS = 3;

const DIFFICULTY_OPTIONS: { value: Difficulty; label: string }[] = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
  { value: "MIXED", label: "Mixed" },
];

const QUESTION_TYPE_OPTIONS: { value: QuestionTypeFilter; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "mcq", label: "MCQ" },
  { value: "short_answer", label: "Short answer" },
  { value: "long_answer", label: "Long answer" },
  { value: "case_study", label: "Case study" },
];

export default function TeacherGeneratePage() {
  const [difficulty] = useState<Difficulty>("MEDIUM");
  const [questionType] = useState<QuestionTypeFilter>("all");
  const [count, setCount] = useState(5);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [uploadedReferences, setUploadedReferences] = useState<UploadedReference[]>([]);
  const [rgd, setRgd] = useState<MathRgdConfig>({
    enabled: false,
    minScore: 3,
    mutations: { target: true, world: true, constraint: false, representation: false },
  });
  const [directive, setDirective] = useState<MathTeacherDirective>({
    surfaceStyle: "compact",
  });
  const urlParamsApplied = useRef(false);

  const {
    generate,
    activeLoading,
    error,
    sessionResults,
    runs,
    focusedRunId,
    queuePanelOpen,
    openQueuePanel,
    focusRun,
    closeQueuePanel,
    continueInBackground,
    dismissRun,
  } = useGenerateQuestions();
  const resultsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (urlParamsApplied.current) return;
    const params = new URLSearchParams(window.location.search);
    const urlPin = params.get("pin");
    if (urlPin) {
      urlParamsApplied.current = true;
      setPinnedIds((prev) =>
        prev.includes(urlPin) ? prev : [...prev, urlPin].slice(0, MAX_PINS)
      );
    }
  }, []);

  const selectedReferenceCount =
    pinnedIds.length > 0
      ? pinnedIds.length
      : uploadedReferences.length > 0
        ? uploadedReferences.length
        : 0;

  const hasReferences = uploadedReferences.length > 0 || pinnedIds.length > 0;

  const togglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < MAX_PINS ? [...prev, id] : prev
    );
  };

  const handleGenerate = () => {
    if (!hasReferences) return;
    void generate({
      documentId: "upload",
      chapterNumber: 1,
      difficulty,
      questionType,
      count,
      pinnedReferenceIds: pinnedIds.length ? pinnedIds : undefined,
      uploadedReferences: uploadedReferences.length ? uploadedReferences : undefined,
      rgd: rgd.enabled ? rgd : undefined,
      directive,
    });
  };

  return (
    <TeacherShell
      wide
      title="Generate Math Questions"
      subtitle="Upload or pin exemplars → profile → LLM generate → self-play → math experts → refine."
      headerExtra={
        <p className="mt-2 text-sm">
          <Link href="/teacher/kb-picker" className="text-brand underline">
            Browse full question bank → KB Picker
          </Link>
          {" · "}
          <Link href="/teacher/review" className="text-brand underline">
            Review math drafts
          </Link>
        </p>
      }
    >
      <section className="relative rounded-2xl border border-dashed border-slate-200 bg-slate-50/90 p-5">
        <span className="absolute right-4 top-4 rounded-full bg-slate-200/90 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Coming soon
        </span>
        <p className="mb-4 pr-28 text-xs text-slate-400">
          Book, chapter, difficulty, and question-type presets will apply once inline KB selection is ready.
          Use KB Picker or upload a worksheet below.
        </p>
        <div className="pointer-events-none grid gap-4 opacity-50 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-slate-500">Book</span>
            <select
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-slate-500"
              value="ganita-prakash-7"
              disabled
              tabIndex={-1}
              aria-disabled
            >
              <option value="ganita-prakash-7">Ganita Prakash (Class 7)</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-500">Chapter</span>
            <select
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-slate-500"
              value="1"
              disabled
              tabIndex={-1}
              aria-disabled
            >
              <option value="1">Chapter 1</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-500">Difficulty</span>
            <select
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-slate-500"
              value={difficulty}
              disabled
              tabIndex={-1}
              aria-disabled
            >
              {DIFFICULTY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-500">Question type</span>
            <select
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-slate-500"
              value={questionType}
              disabled
              tabIndex={-1}
              aria-disabled
            >
              {QUESTION_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <MathDirectivePanel directive={directive} onChange={setDirective} />

      <MathRgdPanel rgd={rgd} onChange={setRgd} />

      <ReferenceUpload
        subject="math"
        onExtracted={(refs) => {
          setUploadedReferences(refs);
          setPinnedIds((prev) => {
            const keptUploadPins = prev.filter((id) => refs.some((r) => r.id === id));
            if (keptUploadPins.length) return keptUploadPins.slice(0, MAX_PINS);
            return refs.map((r) => r.id).slice(0, MAX_PINS);
          });
        }}
        onClear={() => {
          setUploadedReferences([]);
          setPinnedIds([]);
        }}
      />

      {uploadedReferences.length > 0 && (
        <UploadedReferenceList
          references={uploadedReferences}
          pinnedIds={pinnedIds}
          onTogglePin={togglePin}
        />
      )}

      {(pinnedIds.length > 0 || uploadedReferences.length > 0) && (
        <p className="text-center text-xs text-slate-500">
          {pinnedIds.length > 0 ? (
            <>
              <span className="font-medium text-brand">{pinnedIds.length}/{MAX_PINS}</span> reference
              {pinnedIds.length === 1 ? "" : "s"} pinned — generation uses{" "}
              <span className="font-medium">only pinned</span> exemplars.
            </>
          ) : (
            <>
              No pins — generation will auto-pick from{" "}
              <span className="font-medium">{uploadedReferences.length}</span> uploaded question
              {uploadedReferences.length === 1 ? "" : "s"}.
            </>
          )}
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <CountInput
          value={count}
          onChange={setCount}
          selectedReferenceCount={selectedReferenceCount}
        />
        <button
          type="button"
          onClick={handleGenerate}
          className="w-full rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow hover:opacity-90 sm:w-auto sm:min-w-[14rem]"
        >
          {activeLoading ? "Generating…" : `Generate ${count} math question(s)`}
        </button>
      </section>

      {!hasReferences && (
        <p className="text-center text-xs text-slate-500">
          Upload a worksheet or pin exemplars below to generate questions.
        </p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {sessionResults.length > 0 && (
        <section ref={resultsRef} className="space-y-8">
          {sessionResults.map((entry) => (
            <div key={entry.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">
                  Generated ({entry.response.generated.length}/{entry.questionCount})
                </h2>
                <span className="text-xs text-slate-500">
                  {entry.response.elapsedMs}ms · {entry.response.referencesUsed.length} reference
                  {entry.response.referencesUsed.length === 1 ? "" : "s"} used
                </span>
              </div>

              {entry.response.referencesUsed.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                  <p className="font-medium text-slate-700">References used for this run</p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    {entry.response.referencesUsed.map((r) => (
                      <li key={r.id}>
                        <span className="font-medium text-brand">{r.source}</span> · {r.label} ·{" "}
                        <span className="text-slate-500">{r.id}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {entry.response.generated.map((q, i) => (
                <GeneratedQuestionCard
                  key={`${entry.id}-${i}`}
                  index={i + 1}
                  question={q}
                  cartSnapshot={fromMathGeneratedQuestion(q, entry.response.sessionId, i)}
                />
              ))}

              {entry.response.failedCount > 0 && (
                <p className="text-sm text-amber-700">
                  {entry.response.failedCount} generation attempt(s) did not produce a valid question.
                </p>
              )}

              {entry.response.generated.length === 0 && entry.response.lastError && (
                <details className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  <summary className="cursor-pointer font-medium">Validation details</summary>
                  <p className="mt-2 whitespace-pre-wrap text-xs">{entry.response.lastError}</p>
                </details>
              )}
            </div>
          ))}
        </section>
      )}

      <GenerationQueuePanel
        open={queuePanelOpen}
        runs={runs}
        focusedRunId={focusedRunId}
        subjectLabel="Math"
        onFocusRun={focusRun}
        onContinueBackground={continueInBackground}
        onClose={closeQueuePanel}
        onViewResults={() => {
          closeQueuePanel();
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        onDismissRun={dismissRun}
      />

      {!queuePanelOpen && runs.length > 0 && (
        <GenerationQueueDock runs={runs} onOpenRun={openQueuePanel} />
      )}
    </TeacherShell>
  );
}
