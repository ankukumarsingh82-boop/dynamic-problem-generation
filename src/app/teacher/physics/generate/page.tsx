"use client";

import { useRef, useState } from "react";
import type { PhysicsDifficulty, PhysicsExamTier } from "@/physics/types";
import type { UploadedReference } from "@/generation/types";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import {
  GenerationQueueDock,
  GenerationQueuePanel,
} from "@/components/generate/GenerationLivePanel";
import { PhysicsGeneratedCard } from "@/components/physics/PhysicsGeneratedCard";
import { ReferenceUpload } from "@/components/generate/ReferenceUpload";
import { UploadedReferenceList } from "@/components/generate/UploadedReferenceList";
import { CountInput } from "@/components/generate/CountInput";
import { PhysicsDirectivePanel } from "@/components/physics/PhysicsDirectivePanel";
import { PhysicsRgdPanel } from "@/components/physics/PhysicsRgdPanel";
import { usePhysicsGenerate } from "@/hooks/usePhysicsGenerate";
import { fromPhysicsGenerated } from "@/lib/worksheet/normalize";
import { PHYSICS_EXAM_TIERS, PHYSICS_TOPICS } from "@/physics/types";
import type { PhysicsRgdConfig, TeacherGenerationDirective } from "@/physics/types";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";
import Link from "next/link";

const MAX_PINS = 3;

export default function PhysicsGeneratePage() {
  const [examTier, setExamTier] = useState<PhysicsExamTier>("JEE_ADVANCED");
  const [topicSlug, setTopicSlug] = useState(PHYSICS_TOPICS[0]?.slug ?? "incline-friction");
  const [difficulty, setDifficulty] = useState<PhysicsDifficulty>("medium");
  const [count, setCount] = useState(3);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [uploadedReferences, setUploadedReferences] = useState<UploadedReference[]>([]);
  const [directive, setDirective] = useState<TeacherGenerationDirective>({
    diagramPreference: "auto",
    surfaceStyle: "compact",
  });
  const [rgd, setRgd] = useState<PhysicsRgdConfig>({
    enabled: false,
    minScore: 3,
    mutations: { target: true, world: true, constraint: false, representation: false },
  });

  const {
    generate,
    loading,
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
  } = usePhysicsGenerate();
  const resultsRef = useRef<HTMLElement | null>(null);

  const selectedReferenceCount =
    pinnedIds.length > 0
      ? pinnedIds.length
      : uploadedReferences.length > 0
        ? uploadedReferences.length
        : 0;

  const togglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < MAX_PINS ? [...prev, id] : prev
    );
  };

  const handleGenerate = () => {
    void generate({
      examTier,
      topicSlug,
      difficulty,
      count,
      pinnedReferenceIds: pinnedIds.length ? pinnedIds : undefined,
      uploadedReferences,
      directive,
      rgd: rgd.enabled ? rgd : undefined,
    });
  };

  return (
    <TeacherShell
      wide
      title="Generate Physics Questions"
      subtitle="Upload or pin exemplars → profile → LLM generate → self-play → physics experts → refine (Wan pipeline)."
      headerExtra={
        <p className="mt-2 text-sm">
          <Link href="/teacher/physics/review" className="text-brand underline">
            Review physics drafts
          </Link>
        </p>
      }
    >
      <section className="relative rounded-2xl border border-dashed border-slate-200 bg-slate-50/90 p-5">
        <span className="absolute right-4 top-4 rounded-full bg-slate-200/90 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Coming soon
        </span>
        <p className="mb-4 pr-28 text-xs text-slate-400">
          Exam, topic, and difficulty presets will apply once the curated dataset is ready.
        </p>
        <div className="pointer-events-none grid gap-4 opacity-50 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-slate-500">Exam</span>
            <select
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-slate-500"
              value={examTier}
              disabled
              tabIndex={-1}
              aria-disabled
            >
              {PHYSICS_EXAM_TIERS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-500">Topic</span>
            <select
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-slate-500"
              value={topicSlug}
              disabled
              tabIndex={-1}
              aria-disabled
            >
              {PHYSICS_TOPICS.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm sm:col-span-2 sm:max-w-xs">
            <span className="font-medium text-slate-500">Difficulty</span>
            <select
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-slate-500"
              value={difficulty}
              disabled
              tabIndex={-1}
              aria-disabled
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>
      </section>

      <PhysicsDirectivePanel directive={directive} onChange={setDirective} />

      <PhysicsRgdPanel rgd={rgd} onChange={setRgd} />

      <ReferenceUpload
        subject="physics"
        onExtracted={(refs) => {
          setUploadedReferences(refs);
          setPinnedIds((prev) => prev.filter((id) => refs.some((r) => r.id === id)));
        }}
        onClear={() => {
          setUploadedReferences([]);
          setPinnedIds((prev) => prev.filter((id) => !id.startsWith(UPLOAD_REFERENCE_PREFIX)));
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
          {activeLoading ? "Generating…" : `Generate ${count} physics question(s)`}
        </button>
      </section>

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
                <PhysicsGeneratedCard
                  key={`${entry.id}-${q.id}`}
                  q={q}
                  cartSnapshot={fromPhysicsGenerated(q, entry.response.sessionId, i)}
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
        subjectLabel="Physics"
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
