"use client";

import { useCallback, useEffect, useState } from "react";
import { MathText } from "@/components/MathText";
import { SolutionDisplay } from "@/components/SolutionDisplay";
import {
  ReviewStatusTabs,
  type ReviewStatusFilter,
} from "@/components/review/ReviewStatusTabs";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { WorksheetSelectCheckbox } from "@/components/worksheet/WorksheetSelectCheckbox";
import { fromStoredMathDraft } from "@/lib/worksheet/normalize";

interface DraftRow {
  id: string;
  body: string;
  answer: string;
  status: string;
  difficulty: string;
  createdAt: string;
  questionType: string;
  options: { key: string; text: string }[] | null;
  correctOption: string | null;
  solutionSteps: string[];
  documentId: string;
  chapterNumber: number;
}

export default function TeacherReviewPage() {
  const [statusFilter, setStatusFilter] = useState<ReviewStatusFilter>("PENDING");
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/generation/drafts?status=${statusFilter}`);
      if (!res.ok) {
        throw new Error(`Failed to load drafts (${res.status})`);
      }
      const data = (await res.json()) as { drafts?: DraftRow[] };
      setDrafts(data.drafts ?? []);
    } catch (error) {
      setDrafts([]);
      setLoadError(error instanceof Error ? error.message : "Failed to load drafts");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (id: string, status: "APPROVED" | "REJECTED") => {
    await fetch("/api/generation/drafts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    void load();
  };

  const emptyMessage =
    statusFilter === "PENDING"
      ? "No pending drafts. Generate questions to review them here."
      : "No approved drafts yet. Approve pending questions to build your worksheet library.";

  return (
    <TeacherShell
      title="Math Review"
      subtitle="Approve generated questions, then add approved ones to your worksheet."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ReviewStatusTabs value={statusFilter} onChange={setStatusFilter} />
        {statusFilter === "APPROVED" && drafts.length > 0 && (
          <p className="text-sm text-slate-500">
            {drafts.length} approved — select questions to add to worksheet
          </p>
        )}
      </div>

      {loading && <p className="text-slate-500">Loading…</p>}
      {!loading && loadError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      )}
      {!loading && !loadError && drafts.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-slate-500">
          {emptyMessage}
        </p>
      )}

      <ul className="space-y-4">
        {drafts.map((d) => {
          const cartSnapshot =
            statusFilter === "APPROVED" ? fromStoredMathDraft(d) : null;

          return (
            <li
              key={d.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-sm text-slate-500">
                  {d.difficulty} · Ch {d.chapterNumber} ·{" "}
                  <span
                    className={
                      d.status === "APPROVED"
                        ? "font-medium text-green-700"
                        : "font-medium text-amber-700"
                    }
                  >
                    {d.status}
                  </span>
                </p>
                {cartSnapshot && <WorksheetSelectCheckbox snapshot={cartSnapshot} />}
              </div>
              <p className="mt-2 text-sm">
                <MathText text={d.body} normalizeBare />
              </p>
              {d.options && d.options.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm">
                  {d.options.map((o) => (
                    <li key={o.key}>
                      <span className="font-semibold text-brand">{o.key})</span>{" "}
                      <MathText text={o.text} normalizeBare />
                    </li>
                  ))}
                </ul>
              )}
              {d.answer && (
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Answer: <MathText text={d.answer} normalizeBare />
                </p>
              )}
              <SolutionDisplay steps={d.solutionSteps} answer={d.answer} />
              {statusFilter === "PENDING" && (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void updateStatus(d.id, "APPROVED")}
                    className="rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white hover:opacity-90"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateStatus(d.id, "REJECTED")}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:opacity-90"
                  >
                    Reject
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </TeacherShell>
  );
}
