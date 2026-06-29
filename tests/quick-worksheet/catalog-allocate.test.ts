import { describe, expect, it } from "vitest";
import {
  getAvailableClasses,
  getChaptersForClass,
  getChapterById,
  quickWorksheetTitle,
} from "@/lib/quick-worksheet/chapter-catalog";
import {
  allocateChapterSlot,
  splitCountAcrossChapters,
} from "@/lib/quick-worksheet/allocate-questions";
import type { ChapterPools } from "@/lib/quick-worksheet/search-pools";
import type { PooledQuestion } from "@/lib/quick-worksheet/types";
import { validateQuickWorksheetRequest } from "@/lib/quick-worksheet/build-worksheet";

function mockPool(
  id: string,
  tier: "direct" | "extended",
  type: string,
  difficulty = "MEDIUM"
): PooledQuestion {
  return {
    catalogChapterId: "power-play",
    sourceTier: tier,
    searchTerm: "test",
    question: {
      question_id: id,
      question_number: "1",
      page_number: 1,
      exercise: "ex",
      body: `Question ${id}`,
      question_type: type,
      difficulty,
    },
  };
}

function emptyPools(overrides?: Partial<ChapterPools>): ChapterPools {
  return {
    catalogChapterId: "power-play",
    direct: [],
    extended: [],
    directRelaxed: [],
    extendedRelaxed: [],
    all: [],
    warnings: [],
    ...overrides,
  };
}

describe("chapter-catalog", () => {
  it("has 14 class 8 chapters", () => {
    expect(getChaptersForClass("8")).toHaveLength(14);
  });

  it("only enables class 8", () => {
    const classes = getAvailableClasses();
    expect(classes.find((c) => c.level === "8")?.enabled).toBe(true);
    expect(classes.find((c) => c.level === "7")?.enabled).toBe(false);
  });

  it("resolves chapter by id", () => {
    const ch = getChapterById("8", "power-play");
    expect(ch?.displayName).toBe("Power Play");
    expect(ch?.extendedTerms).toContain("Exponents & Powers");
  });

  it("builds auto title", () => {
    expect(quickWorksheetTitle("8", ["Power Play", "Quadrilaterals"])).toBe(
      "Class 8 — Power Play, Quadrilaterals"
    );
  });
});

describe("splitCountAcrossChapters", () => {
  it("splits evenly with remainder to first chapters", () => {
    expect(splitCountAcrossChapters(10, 3)).toEqual([4, 3, 3]);
  });
});

describe("allocateChapterSlot", () => {
  it("prefers 70% direct and 30% extended", () => {
    const direct = Array.from({ length: 10 }, (_, i) =>
      mockPool(`d${i}`, "direct", "mcq")
    );
    const extended = Array.from({ length: 10 }, (_, i) =>
      mockPool(`e${i}`, "extended", "mcq")
    );
    const pools = emptyPools({ direct, extended, directRelaxed: direct, extendedRelaxed: extended, all: [...direct, ...extended] });
    const used = new Set<string>();
    const { selected, shortfall } = allocateChapterSlot(pools, "mcq", 10, "MEDIUM", used);
    expect(shortfall).toBe(0);
    expect(selected).toHaveLength(10);
    const directCount = selected.filter((s) => s.sourceTier === "direct").length;
    const extendedCount = selected.filter((s) => s.sourceTier === "extended").length;
    expect(directCount).toBe(7);
    expect(extendedCount).toBe(3);
  });

  it("dedupes globally via usedInRun set", () => {
    const q = mockPool("same-id", "direct", "mcq");
    const pools = emptyPools({
      direct: [q],
      directRelaxed: [q],
      all: [q],
    });
    const used = new Set<string>();
    const first = allocateChapterSlot(pools, "mcq", 1, "MEDIUM", used);
    expect(first.selected).toHaveLength(1);
    const second = allocateChapterSlot(pools, "mcq", 1, "MEDIUM", used);
    expect(second.selected).toHaveLength(0);
    expect(second.shortfall).toBe(1);
  });
});

describe("validateQuickWorksheetRequest", () => {
  it("requires chapters and counts", () => {
    expect(
      validateQuickWorksheetRequest({
        classLevel: "8",
        chapterIds: [],
        counts: { mcq: 1, short_answer: 0, long_answer: 0, case_study: 0 },
        difficulty: "MEDIUM",
      })
    ).toMatch(/chapter/i);
  });
});
