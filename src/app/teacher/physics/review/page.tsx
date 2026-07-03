"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MathText } from "@/components/MathText";
import { SolutionDisplay } from "@/components/SolutionDisplay";
import { prepareSolutionAnswerForDisplay } from "@/lib/math/normalize-solution";
import {
  ReviewStatusTabs,
  type ReviewStatusFilter,
} from "@/components/review/ReviewStatusTabs";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { WorksheetSelectCheckbox } from "@/components/worksheet/WorksheetSelectCheckbox";
import { fromStoredPhysicsDraft } from "@/lib/worksheet/normalize";

interface DraftRow {
  id: string;
  body: string;
  answer: string;
  status: string;
  difficulty: string;
  createdAt: string;
  meta: {
    exam_tier?: string;
    reference_label?: string;
    question_type?: string;
    options?: { key: string; text: string }[];
    correct_option?: string;
  };
  validation: { novelty_score?: number; mutation?: string; C?: number; L?: number } | null;
  solutionSteps: string[];
}

export default function PhysicsReviewPage() {
  const [statusFilter, setStatusFilter] = useState<ReviewStatusFilter>("PENDING");
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/physics/drafts?status=${statusFilter}`);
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
    await fetch("/api/physics/drafts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    void load();
  };

  const emptyMessage =
    statusFilter === "PENDING"
      ? "No pending physics drafts."
      : "No approved physics drafts yet. Approve pending questions to add them to worksheets.";

  return (
    <TeacherShell
      title="Review Physics Drafts"
      subtitle="Approve generated questions, then add approved ones to your worksheet."
      headerExtra={
        <Link href="/teacher/physics/generate" className="text-sm text-brand underline">
          ← Back to generate
        </Link>
      }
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
            statusFilter === "APPROVED" ? fromStoredPhysicsDraft(d) : null;

          return (
            <li key={d.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-xs text-slate-500">
                  {d.meta.exam_tier} · {d.difficulty} · novelty{" "}
                  {d.validation?.novelty_score ?? "—"}% · C={d.validation?.C ?? "—"} L=
                  {d.validation?.L ?? "—"} · {d.validation?.mutation} ·{" "}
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
                <MathText text={d.body} />
              </p>
              {d.meta.options && d.meta.options.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm">
                  {d.meta.options.map((o) => (
                    <li key={o.key}>
                      <span className="font-semibold text-brand">{o.key})</span>{" "}
                      <MathText text={o.text} />
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-sm font-medium">
                Answer:{" "}
                <MathText text={prepareSolutionAnswerForDisplay(d.answer)} normalizeBare />
              </p>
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
