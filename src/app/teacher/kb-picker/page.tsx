"use client";

/**
 * KB Question Picker — browse curriculum questions from the live Knowledge Base.
 *
 * Manual test checklist:
 * 1. Set KB_API_BASE_URL + KB_API_KEY in .env; restart dev server
 * 2. Open /teacher/kb-picker
 * 3. a_square_and_a_cube_ch1.pdf → Ch1 → figure_it_out → Q1-10 (MCQ options visible)
 * 4. Q3 case_study shows sub-parts 3(i)–3(v) under parent stem
 * 5. Number Play → pages 10-14
 * 6. Quadrilaterals → ch4 → exercise → Q1-5
 * 7. Image thumbnail on question with image_url
 * 8. Empty chapter book shows amber warning
 * 9. Ghost library book filtered from dropdown
 * 10. Nav tabs switch cleanly between Generate and KB Picker
 */

import Link from "next/link";
import { KbPickerPanel } from "@/components/kb-picker/KbPickerPanel";
import { KbQuestionCard } from "@/components/kb-picker/KbQuestionCard";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import type { KbQuestion } from "@/lib/kb/client";
import { fromKbQuestion } from "@/lib/worksheet/normalize";

export default function KbPickerPage() {
  const renderQuestionCard = (
    question: KbQuestion,
    ctx: { documentId: string; chapterNumber: string }
  ) => {
    const chapterNum = parseInt(ctx.chapterNumber, 10);
    const cartSnapshot =
      question.question_id && ctx.documentId && !Number.isNaN(chapterNum)
        ? fromKbQuestion(question, {
            documentId: ctx.documentId,
            chapterNumber: chapterNum,
          })
        : null;

    return (
      <KbQuestionCard
        question={question}
        cartSnapshot={cartSnapshot}
        actions={
          question.question_id ? (
            <Link
              href={`/teacher/generate?documentId=${encodeURIComponent(ctx.documentId)}&chapterNumber=${encodeURIComponent(ctx.chapterNumber)}&pin=${encodeURIComponent(question.question_id)}`}
              className="rounded-lg border border-brand/30 bg-brand-soft px-2 py-1 text-xs font-medium text-brand hover:bg-brand/10"
              title="Open Generate and pin this question"
            >
              Use as reference
            </Link>
          ) : null
        }
      />
    );
  };

  return (
    <TeacherShell
      title="KB Picker"
      subtitle="Browse and verify curriculum questions from the live Knowledge Base"
      wide
    >
      <KbPickerPanel renderQuestionCard={renderQuestionCard} />
    </TeacherShell>
  );
}
