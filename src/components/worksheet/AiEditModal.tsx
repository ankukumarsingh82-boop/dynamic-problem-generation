"use client";

import { useState } from "react";
import { MathText } from "@/components/MathText";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

export function AiEditModal({
  worksheetId,
  questionId,
  current,
  onClose,
  onAccept,
}: {
  worksheetId: string;
  questionId: string;
  current: WorksheetQuestionSnapshot;
  onClose: () => void;
  onAccept: (suggested: WorksheetQuestionSnapshot) => void;
}) {
  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<WorksheetQuestionSnapshot | null>(null);
  const [rationale, setRationale] = useState<string | null>(null);

  const runAiEdit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/worksheets/${worksheetId}/questions/${encodeURIComponent(questionId)}/ai-edit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instruction: instruction || undefined }),
        }
      );
      const data = (await res.json()) as {
        suggested?: WorksheetQuestionSnapshot;
        rationale?: string;
        error?: string;
      };
      if (!res.ok || !data.suggested) {
        throw new Error(data.error ?? "AI edit failed");
      }
      setSuggested(data.suggested);
      setRationale(data.rationale ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI edit failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-slate-900">AI Edit Question</h3>
        <p className="mt-1 text-sm text-slate-500">
          Describe how you want this question changed (optional).
        </p>
        <textarea
          className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          rows={2}
          placeholder='e.g. "Make it easier" or "Use different numbers"'
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
        />
        <button
          type="button"
          disabled={loading}
          onClick={() => void runAiEdit()}
          className="mt-3 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Generating…" : suggested ? "Regenerate" : "Generate suggestion"}
        </button>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase text-slate-500">Current</p>
            <p className="mt-2 text-sm">
              <MathText text={current.body} />
            </p>
          </div>
          {suggested && (
            <div className="rounded-lg border border-brand/30 bg-brand-soft/30 p-3">
              <p className="text-xs font-semibold uppercase text-brand">Suggested</p>
              <p className="mt-2 text-sm">
                <MathText text={suggested.body} />
              </p>
              {rationale && (
                <p className="mt-2 text-xs text-slate-500">{rationale}</p>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!suggested}
            onClick={() => suggested && onAccept(suggested)}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
