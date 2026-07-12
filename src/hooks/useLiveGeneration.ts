"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  advanceStepStatuses,
  completeStepStatuses,
  DEFAULT_GENERATION_STEPS,
  failStepStatuses,
  initialStepStatuses,
  STEP_ADVANCE_MS,
  type GenerationStepStatus,
} from "@/lib/shared/generation-live";

export type GenerationRunStatus = "idle" | "running" | "complete" | "error";

export interface GeneratedResponseBase {
  generated: unknown[];
}

export interface GenerationRun<TResponse extends GeneratedResponseBase> {
  id: string;
  queueIndex: number;
  status: GenerationRunStatus;
  stepStatuses: GenerationStepStatus[];
  questionCount: number;
  result: TResponse | null;
  error: string | null;
  startedAt: number;
}

export interface SessionResult<TResponse extends GeneratedResponseBase> {
  id: string;
  response: TResponse;
  questionCount: number;
}

function createRun<TResponse extends GeneratedResponseBase>(
  count: number,
  queueIndex: number
): GenerationRun<TResponse> {
  return {
    id: crypto.randomUUID(),
    queueIndex,
    status: "running",
    stepStatuses: initialStepStatuses(DEFAULT_GENERATION_STEPS.length),
    questionCount: count,
    result: null,
    error: null,
    startedAt: Date.now(),
  };
}

export function useLiveGeneration<
  TForm extends { count: number },
  TResponse extends GeneratedResponseBase,
>({ endpoint }: { endpoint: string }) {
  const [runs, setRuns] = useState<GenerationRun<TResponse>[]>([]);
  const [sessionResults, setSessionResults] = useState<SessionResult<TResponse>[]>([]);
  const [queuePanelOpen, setQueuePanelOpen] = useState(false);
  const [focusedRunId, setFocusedRunId] = useState<string | null>(null);
  const timersRef = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  const stopRunTimer = useCallback((runId: string) => {
    const timer = timersRef.current.get(runId);
    if (!timer) return;
    clearInterval(timer);
    timersRef.current.delete(runId);
  }, []);

  const startRunTimer = useCallback((runId: string) => {
    if (timersRef.current.has(runId)) return;
    const timer = setInterval(() => {
      setRuns((current) =>
        current.map((run) => {
          if (run.id !== runId || run.status !== "running") return run;
          return { ...run, stepStatuses: advanceStepStatuses(run.stepStatuses) };
        })
      );
    }, STEP_ADVANCE_MS);
    timersRef.current.set(runId, timer);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearInterval(timer));
      timers.clear();
    };
  }, []);

  const rememberResult = useCallback(
    (runId: string, response: TResponse, questionCount: number) => {
      setSessionResults((prev) =>
        prev.some((entry) => entry.id === runId)
          ? prev
          : [...prev, { id: runId, response, questionCount }]
      );
    },
    []
  );

  const patchRun = useCallback(
    (runId: string, patch: Partial<GenerationRun<TResponse>>) => {
      setRuns((current) =>
        current.map((run) => (run.id === runId ? { ...run, ...patch } : run))
      );
    },
    []
  );

  const openQueuePanel = useCallback((runId?: string) => {
    setQueuePanelOpen(true);
    if (runId) setFocusedRunId(runId);
  }, []);

  const focusRun = useCallback((runId: string) => {
    setFocusedRunId(runId);
    setQueuePanelOpen(true);
  }, []);

  const closeQueuePanel = useCallback(() => {
    setQueuePanelOpen(false);
  }, []);

  const continueInBackground = useCallback(() => {
    setQueuePanelOpen(false);
  }, []);

  const dismissRun = useCallback(
    (runId: string) => {
      stopRunTimer(runId);
      setRuns((current) => {
        const next = current.filter((run) => run.id !== runId);
        setFocusedRunId((focused) =>
          focused !== runId ? focused : (next[next.length - 1]?.id ?? null)
        );
        return next;
      });
    },
    [stopRunTimer]
  );

  const executeFetch = useCallback(
    async (runId: string, form: TForm) => {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = (await res.json()) as TResponse & { error?: string };
        if (!res.ok) throw new Error(data.error ?? "Generation failed");

        rememberResult(runId, data, form.count);
        stopRunTimer(runId);
        patchRun(runId, {
          status: "complete",
          stepStatuses: completeStepStatuses(DEFAULT_GENERATION_STEPS.length),
          result: data,
          error: null,
        });
      } catch (e) {
        const message = e instanceof Error ? e.message : "Generation failed";
        stopRunTimer(runId);
        setRuns((current) =>
          current.map((run) =>
            run.id === runId
              ? {
                  ...run,
                  status: "error",
                  stepStatuses: failStepStatuses(run.stepStatuses),
                  error: message,
                  result: null,
                }
              : run
          )
        );
      }
    },
    [endpoint, patchRun, rememberResult, stopRunTimer]
  );

  const generate = useCallback(
    (form: TForm) => {
      const nextRun = createRun<TResponse>(form.count, 0);
      setRuns((current) => [
        ...current,
        { ...nextRun, queueIndex: current.length + 1 },
      ]);
      setFocusedRunId(nextRun.id);
      setQueuePanelOpen(true);
      startRunTimer(nextRun.id);
      void executeFetch(nextRun.id, form);
    },
    [executeFetch, startRunTimer]
  );

  const focusedRun = runs.find((run) => run.id === focusedRunId) ?? runs[runs.length - 1] ?? null;
  const loading = runs.some((run) => run.status === "running");
  const activeLoading = loading;

  return {
    generate,
    loading,
    activeLoading,
    error: runs.find((run) => run.error)?.error ?? null,
    sessionResults,
    runs,
    focusedRun,
    focusedRunId: focusedRun?.id ?? null,
    queuePanelOpen,
    openQueuePanel,
    focusRun,
    closeQueuePanel,
    continueInBackground,
    dismissRun,
  };
}
