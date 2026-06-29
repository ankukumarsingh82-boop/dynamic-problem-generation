"use client";

import { MathText } from "@/components/MathText";
import { AiEditModal } from "@/components/worksheet/AiEditModal";
import {
  displayQuestionContent,
  type WorksheetQuestionItem,
  type WorksheetQuestionSnapshot,
} from "@/types/worksheet";
import { useState } from "react";

export function WorksheetQuestionCard({
  item,
  number,
  isEditing,
  showAnswerKey,
  worksheetId,
  onChange,
  onAiAccept,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  item: WorksheetQuestionItem;
  number: number;
  isEditing: boolean;
  showAnswerKey: boolean;
  worksheetId: string;
  onChange: (patch: Partial<WorksheetQuestionSnapshot>) => void;
  onAiAccept: (suggested: WorksheetQuestionSnapshot) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const content = displayQuestionContent(item);
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <>
      <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-slate-800">
            {number}.{" "}
            {isEditing ? (
              <textarea
                className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm"
                rows={3}
                value={content.body}
                onChange={(e) => onChange({ body: e.target.value })}
              />
            ) : (
              <span className="font-normal">
                <MathText text={content.body} />
              </span>
            )}
            <span className="ml-1 text-slate-400">[{item.marks}]</span>
          </p>
          {isEditing && (
            <div className="flex shrink-0 flex-col gap-1">
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                className="rounded border border-slate-200 px-2 text-xs disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                className="rounded border border-slate-200 px-2 text-xs disabled:opacity-30"
              >
                ↓
              </button>
            </div>
          )}
        </div>

        {content.casePassage && (
          <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm text-slate-700">
            <MathText text={content.casePassage} />
          </div>
        )}

        {content.subQuestions && content.subQuestions.length > 0 && (
          <ul className="mt-3 space-y-3 border-l-2 border-brand/20 pl-4">
            {content.subQuestions.map((sq, si) => (
              <li key={si} className="text-sm text-slate-800">
                <span className="font-medium">{sq.questionNumber ?? `${si + 1}`}. </span>
                <MathText text={sq.body} />
              </li>
            ))}
          </ul>
        )}

        {content.options && content.options.length > 0 && (
          <ul className="mt-3 space-y-2">
            {content.options.map((o, oi) => (
              <li
                key={o.key}
                className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
              >
                {isEditing ? (
                  <div className="flex gap-2">
                    <span className="font-semibold text-brand">{o.key})</span>
                    <input
                      className="flex-1 rounded border border-slate-300 px-2 py-0.5"
                      value={o.text}
                      onChange={(e) => {
                        const next = [...(content.options ?? [])];
                        next[oi] = { ...o, text: e.target.value };
                        onChange({ options: next });
                      }}
                    />
                  </div>
                ) : (
                  <>
                    <span className="font-semibold text-brand">{o.key})</span>{" "}
                    <MathText text={o.text} />
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {showAnswerKey && (
          <p className="mt-3 text-sm text-green-700">
            Answer:{" "}
            {content.correctOption ? (
              <span className="font-semibold">{content.correctOption}</span>
            ) : (
              <MathText text={content.answer ?? "—"} />
            )}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="flex items-center gap-1 rounded-lg border border-brand/30 bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand hover:bg-brand/10"
          >
            <span aria-hidden>✦</span> AI Edit
          </button>
          <span className="text-xs text-slate-400 capitalize">
            {content.questionType.replace(/_/g, " ")} · {item.source}
          </span>
        </div>
      </article>

      {aiOpen && (
        <AiEditModal
          worksheetId={worksheetId}
          questionId={item.id}
          current={content}
          onClose={() => setAiOpen(false)}
          onAccept={(suggested) => {
            onAiAccept(suggested);
            setAiOpen(false);
          }}
        />
      )}
    </>
  );
}
