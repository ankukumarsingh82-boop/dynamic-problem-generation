import { randomUUID } from "crypto";
import { prisma } from "@/lib/db/prisma";
import { isDatabasePersistEnabled } from "@/lib/db/persist";
import {
  blobGetWorksheet,
  blobSaveWorksheet,
  isBlobPersistEnabled,
} from "@/lib/db/worksheet-blob";
import { buildSections } from "@/lib/worksheet/section-builder";
import { autoWorksheetTitle } from "@/lib/worksheet/normalize";
import type {
  WorksheetDocument,
  WorksheetQuestionSnapshot,
  WorksheetSection,
} from "@/types/worksheet";

const memoryStore = new Map<string, WorksheetDocument>();

function rowToDocument(row: {
  id: string;
  title: string;
  classLevel: string | null;
  subject: string | null;
  instructions: string | null;
  sectionsJson: string;
  createdAt: Date;
  updatedAt: Date;
}): WorksheetDocument {
  return {
    id: row.id,
    title: row.title,
    classLevel: row.classLevel,
    subject: row.subject,
    instructions: row.instructions,
    sections: JSON.parse(row.sectionsJson) as WorksheetSection[],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function saveEphemeral(doc: WorksheetDocument): Promise<void> {
  if (isBlobPersistEnabled()) {
    await blobSaveWorksheet(doc);
    return;
  }
  memoryStore.set(doc.id, doc);
}

async function loadEphemeral(id: string): Promise<WorksheetDocument | null> {
  if (isBlobPersistEnabled()) {
    return blobGetWorksheet(id);
  }
  return memoryStore.get(id) ?? null;
}

export async function createWorksheet(opts: {
  title?: string;
  classLevel?: string;
  subject?: string;
  instructions?: string;
  questions: WorksheetQuestionSnapshot[];
}): Promise<WorksheetDocument> {
  if (opts.questions.length === 0) {
    throw new Error("At least one question is required");
  }

  const sections = buildSections(opts.questions);
  const title = opts.title?.trim() || autoWorksheetTitle(opts.questions);
  const id = randomUUID();
  const now = new Date();

  const doc: WorksheetDocument = {
    id,
    title,
    classLevel: opts.classLevel ?? null,
    subject: opts.subject ?? "Maths",
    instructions:
      opts.instructions ??
      "All questions are compulsory. Show necessary steps for full marks.",
    sections,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  if (isDatabasePersistEnabled()) {
    try {
      const row = await prisma.worksheet.create({
        data: {
          id,
          title: doc.title,
          classLevel: doc.classLevel,
          subject: doc.subject,
          instructions: doc.instructions,
          sectionsJson: JSON.stringify(sections),
        },
      });
      return rowToDocument(row);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("does not exist") || msg.includes("no such table")) {
        throw new Error(
          "Worksheet table missing. Run: npm run db:setup (then restart the dev server)"
        );
      }
      throw e;
    }
  }

  await saveEphemeral(doc);
  return doc;
}

export async function getWorksheet(id: string): Promise<WorksheetDocument | null> {
  if (isDatabasePersistEnabled()) {
    const row = await prisma.worksheet.findUnique({ where: { id } });
    return row ? rowToDocument(row) : null;
  }
  return loadEphemeral(id);
}

export async function updateWorksheet(
  id: string,
  patch: Partial<Pick<WorksheetDocument, "title" | "instructions" | "sections">>
): Promise<WorksheetDocument | null> {
  const existing = await getWorksheet(id);
  if (!existing) return null;

  const updated: WorksheetDocument = {
    ...existing,
    title: patch.title ?? existing.title,
    instructions: patch.instructions ?? existing.instructions,
    sections: patch.sections ?? existing.sections,
    updatedAt: new Date().toISOString(),
  };

  if (isDatabasePersistEnabled()) {
    const row = await prisma.worksheet.update({
      where: { id },
      data: {
        title: updated.title,
        instructions: updated.instructions,
        sectionsJson: JSON.stringify(updated.sections),
      },
    });
    return rowToDocument(row);
  }

  await saveEphemeral(updated);
  return updated;
}

export function findQuestionInWorksheet(
  doc: WorksheetDocument,
  questionId: string
): { sectionIndex: number; questionIndex: number } | null {
  for (let si = 0; si < doc.sections.length; si++) {
    const qi = doc.sections[si].questions.findIndex((q) => q.id === questionId);
    if (qi >= 0) return { sectionIndex: si, questionIndex: qi };
  }
  return null;
}

/** Test helper */
export function clearMemoryWorksheets() {
  memoryStore.clear();
}
