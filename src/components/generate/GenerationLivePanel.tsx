"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  DEFAULT_GENERATION_STEPS,
  type GenerationStepStatus,
} from "@/lib/shared/generation-live";
import type { GenerationRun, GenerationRunStatus } from "@/hooks/useLiveGeneration";
import { cn } from "@/lib/utils/cn";

function StepIcon({ status, compact }: { status: GenerationStepStatus; compact?: boolean }) {
  const size = compact ? "h-5 w-5 text-[10px]" : "h-7 w-7 text-xs";

  if (status === "done") {
    return (
      <span className={cn("flex items-center justify-center rounded-full bg-green-500 font-bold text-white", size)}>
        OK
      </span>
    );
  }

  if (status === "error") {
    return (
      <span className={cn("flex items-center justify-center rounded-full bg-red-500 font-bold text-white", size)}>
        !
      </span>
    );
  }

  if (status === "active") {
    return (
      <span className={cn("relative flex items-center justify-center", size)}>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand/40 opacity-75" />
        <span className={cn("relative flex items-center justify-center rounded-full bg-brand font-bold text-white", size)}>
          …
        </span>
      </span>
    );
  }

  return (
    <span className={cn("flex items-center justify-center rounded-full border-2 border-slate-200 bg-white text-slate-300", size)}>
      o
    </span>
  );
}

function runStatusLabel(run: GenerationRun<{ generated: unknown[] }>) {
  if (run.status === "running") {
    return `Generating ${run.questionCount} question${run.questionCount === 1 ? "" : "s"}…`;
  }
  if (run.status === "complete") {
    return `${run.result?.generated.length ?? 0} ready`;
  }
  return "Needs attention";
}

function RunStepList({
  stepStatuses,
  compact,
}: {
  stepStatuses: GenerationStepStatus[];
  compact?: boolean;
}) {
  return (
    <ol className={compact ? "space-y-2" : "px-0 py-0"}>
      {DEFAULT_GENERATION_STEPS.map((step, i) => {
        const stepStatus = stepStatuses[i] ?? "pending";
        const isLast = i === DEFAULT_GENERATION_STEPS.length - 1;

        return (
          <li key={step.id} className={compact ? "flex items-center gap-2" : "flex gap-3"}>
            {compact ? (
              <>
                <StepIcon status={stepStatus} compact />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-xs font-medium",
                      stepStatus === "active" && "text-brand",
                      stepStatus === "done" && "text-slate-700",
                      stepStatus === "error" && "text-red-700",
                      stepStatus === "pending" && "text-slate-400"
                    )}
                  >
                    {step.label}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col items-center">
                  <StepIcon status={stepStatus} />
                  {!isLast && (
                    <span
                      className={cn(
                        "my-1 min-h-8 w-0.5 flex-1",
                        stepStatus === "done" ? "bg-green-400" : "bg-slate-200"
                      )}
                    />
                  )}
                </div>
                <div className={cn("pb-4", isLast && "pb-0")}>
                  <p
                    className={cn(
                      "text-sm font-medium",
                      stepStatus === "active" && "text-brand",
                      stepStatus === "done" && "text-slate-800",
                      stepStatus === "error" && "text-red-700",
                      stepStatus === "pending" && "text-slate-400"
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="text-xs text-slate-500">{step.detail}</p>
                </div>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function GenerationQueuePanel({
  open,
  runs,
  focusedRunId,
  subjectLabel,
  onFocusRun,
  onContinueBackground,
  onClose,
  onViewResults,
  onDismissRun,
}: {
  open: boolean;
  runs: GenerationRun<{ generated: unknown[] }>[];
  focusedRunId: string | null;
  subjectLabel: string;
  onFocusRun: (runId: string) => void;
  onContinueBackground: () => void;
  onClose: () => void;
  onViewResults: () => void;
  onDismissRun: (runId: string) => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!open || !mounted || runs.length === 0) return null;

  const focusedRun =
    runs.find((run) => run.id === focusedRunId) ?? runs[runs.length - 1] ?? null;
  if (!focusedRun) return null;

  const runningCount = runs.filter((run) => run.status === "running").length;
  const running = focusedRun.status === "running";
  const complete = focusedRun.status === "complete";
  const failed = focusedRun.status === "error";

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center">
      <div
        className="flex max-h-[min(90vh,720px)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        role="dialog"
        aria-labelledby="generation-queue-title"
      >
        <div className="border-b border-slate-100 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">
            {subjectLabel} generation queue
          </p>
          <h2 id="generation-queue-title" className="mt-1 text-lg font-semibold text-slate-900">
            {runningCount > 0
              ? `${runningCount} batch${runningCount === 1 ? "" : "es"} in progress`
              : "All batches complete"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Each generate request stays in the queue with its own live process
          </p>
        </div>

        <div className="space-y-2 overflow-y-auto border-b border-slate-100 px-5 py-4">
          {runs.map((run) => {
            const selected = run.id === focusedRun.id;
            return (
              <button
                key={run.id}
                type="button"
                onClick={() => onFocusRun(run.id)}
                className={cn(
                  "w-full rounded-xl border px-3 py-3 text-left transition",
                  selected
                    ? "border-brand/30 bg-brand/5 ring-1 ring-brand/20"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Batch #{run.queueIndex} · {runStatusLabel(run)}
                  </p>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      run.status === "running" && "bg-brand/10 text-brand",
                      run.status === "complete" && "bg-green-100 text-green-700",
                      run.status === "error" && "bg-red-100 text-red-700"
                    )}
                  >
                    {run.status}
                  </span>
                </div>
                <div className="mt-2 flex gap-1">
                  {run.stepStatuses.map((status, i) => (
                    <span
                      key={`${run.id}-${i}`}
                      className={cn(
                        "h-1.5 flex-1 rounded-full",
                        status === "done" && "bg-green-400",
                        status === "active" && "animate-pulse bg-brand",
                        status === "error" && "bg-red-400",
                        status === "pending" && "bg-slate-200"
                      )}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto px-5 py-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Batch #{focusedRun.queueIndex} details
          </p>
          <RunStepList stepStatuses={focusedRun.stepStatuses} />

          {failed && focusedRun.error && (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {focusedRun.error}
            </p>
          )}

          {complete && (
            <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
              {focusedRun.result?.generated.length ?? 0} question
              {(focusedRun.result?.generated.length ?? 0) === 1 ? "" : "s"} ready below.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-4">
          {running && (
            <>
              <button
                type="button"
                onClick={onContinueBackground}
                className="flex-1 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-90"
              >
                Continue in background
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Hide
              </button>
            </>
          )}

          {complete && (
            <>
              <button
                type="button"
                onClick={onViewResults}
                className="flex-1 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-90"
              >
                View questions
              </button>
              <button
                type="button"
                onClick={() => onDismissRun(focusedRun.id)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </>
          )}

          {failed && (
            <button
              type="button"
              onClick={() => onDismissRun(focusedRun.id)}
              className="w-full rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export function GenerationQueueDock({
  runs,
  onOpenRun,
}: {
  runs: GenerationRun<{ generated: unknown[] }>[];
  onOpenRun: (runId: string) => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || runs.length === 0) return null;

  const visibleRuns = runs.filter((run) => run.status !== "idle");
  if (visibleRuns.length === 0) return null;

  return createPortal(
    <div className="fixed bottom-24 left-4 z-[55] flex flex-col items-start gap-2">
      {visibleRuns.map((run) => {
        const running = run.status === "running";
        const complete = run.status === "complete";
        const failed = run.status === "error";

        const label = running
          ? visibleRuns.length > 1
            ? `#${run.queueIndex} working`
            : "Working…"
          : complete
            ? visibleRuns.length > 1
              ? `#${run.queueIndex} ready`
              : "Ready"
            : visibleRuns.length > 1
              ? `#${run.queueIndex} failed`
              : "Failed";

        return (
          <button
            key={run.id}
            type="button"
            onClick={() => onOpenRun(run.id)}
            title="Open live process"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold shadow-lg transition hover:scale-[1.03]",
              running && "animate-pulse bg-amber-500 text-white",
              complete && "bg-emerald-600 text-white",
              failed && "bg-rose-600 text-white"
            )}
          >
            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-white/90" />
            {label}
          </button>
        );
      })}
    </div>,
    document.body
  );
}

// Backward-compatible exports for any legacy imports
export const GenerationLivePanel = GenerationQueuePanel;
export const GenerationBackgroundChip = GenerationQueueDock;
