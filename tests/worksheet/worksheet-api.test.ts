import { beforeEach, describe, expect, it } from "vitest";
import {
  clearMemoryWorksheets,
  createWorksheet,
  getWorksheet,
  updateWorksheet,
} from "@/lib/db/worksheet-store";
import type { WorksheetQuestionSnapshot } from "@/types/worksheet";

const mcq: WorksheetQuestionSnapshot = {
  id: "kb:q1",
  source: "kb",
  body: "What is $2+2$?",
  questionType: "mcq",
  options: [{ key: "A", text: "4" }],
  correctOption: "A",
  meta: { sourceBook: "Number Play" },
};

describe("worksheet store", () => {
  beforeEach(() => {
    process.env.VERCEL = "1";
    process.env.DATABASE_URL = "file:./prisma/dev.db";
    clearMemoryWorksheets();
  });

  it("creates and retrieves worksheet in memory", async () => {
    const doc = await createWorksheet({ questions: [mcq] });
    expect(doc.id).toBeTruthy();
    expect(doc.sections).toHaveLength(1);
    const loaded = await getWorksheet(doc.id);
    expect(loaded?.title).toContain("Number Play");
  });

  it("patches worksheet title", async () => {
    const doc = await createWorksheet({ questions: [mcq] });
    const updated = await updateWorksheet(doc.id, { title: "Custom Title" });
    expect(updated?.title).toBe("Custom Title");
  });
});
