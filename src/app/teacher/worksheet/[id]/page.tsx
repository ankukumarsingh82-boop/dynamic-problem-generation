"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { WorksheetActionBar } from "@/components/worksheet/WorksheetActionBar";
import { WorksheetHeader } from "@/components/worksheet/WorksheetHeader";
import {
  applyAiSuggestion,
  applyQuestionPatch,
  WorksheetSectionBlock,
} from "@/components/worksheet/WorksheetSectionBlock";
import type { WorksheetDocument, WorksheetSection } from "@/types/worksheet";

export default function WorksheetPage({ params }: { params: Promise<{ id: string }> }) {
  const [worksheetId, setWorksheetId] = useState<string | null>(null);
  const [doc, setDoc] = useState<WorksheetDocument | null>(null);
  const [draft, setDraft] = useState<WorksheetDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    void params.then((p) => setWorksheetId(p.id));
    try {
      const raw = sessionStorage.getItem("quickWorksheetWarnings");
      if (raw) {
        setWarnings(JSON.parse(raw) as string[]);
        sessionStorage.removeItem("quickWorksheetWarnings");
      }
    } catch {
      // ignore
    }
  }, [params]);

  const load = useCallback(async () => {
    if (!worksheetId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/worksheets/${worksheetId}`);
      const data = (await res.json()) as WorksheetDocument & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to load worksheet");
      setDoc(data);
      setDraft(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [worksheetId]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!worksheetId || !draft) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/worksheets/${worksheetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          instructions: draft.instructions,
          sections: draft.sections,
        }),
      });
      const data = (await res.json()) as WorksheetDocument & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setDoc(data);
      setDraft(data);
      setIsEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const updateSection = (si: number, patch: Partial<WorksheetSection>) => {
    setDraft((d) => {
      if (!d) return d;
      const sections = d.sections.map((s, i) => (i === si ? { ...s, ...patch } : s));
      return { ...d, sections };
    });
  };

  const updateQuestion = (
    si: number,
    qi: number,
    patch: Partial<import("@/types/worksheet").WorksheetQuestionSnapshot>
  ) => {
    setDraft((d) => {
      if (!d) return d;
      const sections = d.sections.map((s, i) => {
        if (i !== si) return s;
        const questions = s.questions.map((q, j) =>
          j === qi ? applyQuestionPatch(q, patch) : q
        );
        return { ...s, questions };
      });
      return { ...d, sections };
    });
  };

  const acceptAiSuggestion = async (
    si: number,
    qi: number,
    suggested: import("@/types/worksheet").WorksheetQuestionSnapshot
  ) => {
    const nextDraft = (() => {
      if (!draft) return null;
      const sections = draft.sections.map((s, i) => {
        if (i !== si) return s;
        const questions = s.questions.map((q, j) =>
          j === qi ? applyAiSuggestion(q, suggested) : q
        );
        return { ...s, questions };
      });
      return { ...draft, sections };
    })();
    if (!nextDraft || !worksheetId) return;
    setDraft(nextDraft);
    setSaving(true);
    try {
      const res = await fetch(`/api/worksheets/${worksheetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: nextDraft.title,
          instructions: nextDraft.instructions,
          sections: nextDraft.sections,
        }),
      });
      const data = (await res.json()) as WorksheetDocument & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setDoc(data);
      setDraft(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const reorderQuestion = (si: number, from: number, to: number) => {
    setDraft((d) => {
      if (!d) return d;
      const sections = d.sections.map((s, i) => {
        if (i !== si) return s;
        const questions = [...s.questions];
        const [moved] = questions.splice(from, 1);
        questions.splice(to, 0, moved);
        return {
          ...s,
          questions: questions.map((q, idx) => ({ ...q, order: idx })),
        };
      });
      return { ...d, sections };
    });
  };

  if (loading) {
    return (
      <TeacherShell title="Worksheet" subtitle="Loading…">
        <p className="text-slate-500">Loading worksheet…</p>
      </TeacherShell>
    );
  }

  if (!draft || error) {
    return (
      <TeacherShell title="Worksheet" subtitle="Not found">
        <p className="text-red-600">{error ?? "Worksheet not found"}</p>
        <Link href="/teacher/generate" className="mt-4 inline-block text-brand hover:underline">
          ← Back to Generate
        </Link>
      </TeacherShell>
    );
  }

  let questionOffset = 1;

  return (
    <TeacherShell
      title="Maths Worksheet"
      subtitle={draft.title}
      headerExtra={
        <Link href="/teacher/generate" className="text-sm text-brand hover:underline">
          ← Add more questions
        </Link>
      }
    >
      {warnings.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <ul className="list-inside list-disc space-y-1">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      <WorksheetHeader
        title={draft.title}
        classLevel={draft.classLevel}
        subject={draft.subject}
        isEditing={isEditing}
        saving={saving}
        onEdit={() => setIsEditing(true)}
        onSave={() => void save()}
        onCancel={() => {
          setDraft(doc);
          setIsEditing(false);
        }}
        onTitleChange={(title) => setDraft((d) => (d ? { ...d, title } : d))}
      />

      {draft.instructions && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          {isEditing ? (
            <textarea
              className="w-full rounded-lg border border-slate-300 px-2 py-1"
              rows={2}
              value={draft.instructions}
              onChange={(e) =>
                setDraft((d) => (d ? { ...d, instructions: e.target.value } : d))
              }
            />
          ) : (
            <p>{draft.instructions}</p>
          )}
        </div>
      )}

      <div className="space-y-8">
        {draft.sections.map((section, si) => {
          const start = questionOffset;
          questionOffset += section.questions.length;
          return (
          <WorksheetSectionBlock
            key={section.id}
            section={section}
            startQuestionNumber={start}
            isEditing={isEditing}
            showAnswerKey={showAnswerKey}
            worksheetId={worksheetId!}
            onSectionChange={(patch) => updateSection(si, patch)}
            onQuestionChange={(qi, patch) => updateQuestion(si, qi, patch)}
            onReorder={(from, to) => reorderQuestion(si, from, to)}
            onAiAccept={(qi, suggested) => void acceptAiSuggestion(si, qi, suggested)}
          />
          );
        })}
      </div>

      <WorksheetActionBar
        showAnswerKey={showAnswerKey}
        onToggleAnswerKey={() => setShowAnswerKey((s) => !s)}
        onPrint={() => window.print()}
      />
    </TeacherShell>
  );
}
