import type { CatalogChapter, ClassOption } from "@/lib/quick-worksheet/types";
import { STATIC_KB_BINDINGS } from "@/lib/quick-worksheet/kb-bindings";

function withBinding(ch: Omit<CatalogChapter, "kbBinding" | "kbAvailable">): CatalogChapter {
  const binding = STATIC_KB_BINDINGS[ch.id];
  return {
    ...ch,
    kbBinding: binding,
    kbAvailable: Boolean(binding),
  };
}

const CLASS_8_CHAPTERS: CatalogChapter[] = [
  withBinding({
    id: "square-and-cube",
    displayName: "A Square and A Cube",
    extendedTerms: ["Squares & Square Roots", "Cubes & Cube Roots"],
    directTerms: ["A Square and A Cube"],
  }),
  withBinding({
    id: "power-play",
    displayName: "Power Play",
    extendedTerms: ["Exponents & Powers"],
    directTerms: ["Power Play"],
  }),
  withBinding({
    id: "story-of-numbers",
    displayName: "A Story of Numbers",
    extendedTerms: ["Rational Numbers"],
    directTerms: ["A Story of Numbers"],
  }),
  withBinding({
    id: "quadrilaterals",
    displayName: "Quadrilaterals",
    extendedTerms: ["Understanding Quadrilaterals", "Practical Geometry"],
    directTerms: ["Quadrilaterals"],
  }),
  withBinding({
    id: "number-play",
    displayName: "Number Play",
    extendedTerms: ["Playing with Numbers"],
    directTerms: ["Number Play"],
  }),
  withBinding({
    id: "we-distribute",
    displayName: "We Distribute, Yet Things Multiply",
    extendedTerms: ["Algebraic Expressions & Identities"],
    directTerms: ["We Distribute Yet Things Multiply", "We Distribute, Yet Things Multiply"],
  }),
  withBinding({
    id: "proportional-reasoning-1",
    displayName: "Proportional Reasoning - 1",
    extendedTerms: ["Comparing Quantities", "Direct & Inverse Proportions"],
    directTerms: ["Proportional Reasoning-1", "Proportional Reasoning - 1"],
  }),
  withBinding({
    id: "fractions-in-disguise",
    displayName: "Fractions in Disguise",
    extendedTerms: ["Rational Numbers"],
    directTerms: ["Fractions in Disguise"],
  }),
  withBinding({
    id: "baudhayana-pythagoras",
    displayName: "The Baudhayana-Pythagoras Theorem",
    extendedTerms: [],
    directTerms: [
      "Baudhayana-Pythagoras Theorem",
      "The Baudhayana-Pythagoras Theorem",
    ],
  }),
  withBinding({
    id: "proportional-reasoning-2",
    displayName: "Proportional Reasoning-2",
    extendedTerms: ["Direct & Inverse Proportions"],
    directTerms: ["Proportional Reasoning-2", "Proportional Reasoning - 2"],
  }),
  withBinding({
    id: "geometric-themes",
    displayName: "Exploring Some Geometric Themes",
    extendedTerms: ["Visualising Solid Shapes", "Practical Geometry"],
    directTerms: ["Exploring Some Geometric Themes"],
  }),
  withBinding({
    id: "dots-and-lines",
    displayName: "Tales by Dots and Lines",
    extendedTerms: ["Introduction to Graphs"],
    directTerms: ["Tales by Dots and Lines"],
  }),
  withBinding({
    id: "algebra-play",
    displayName: "Algebra Play",
    extendedTerms: ["Algebraic Expressions", "Factorisation", "Linear Equations"],
    directTerms: ["Algebra Play"],
  }),
  withBinding({
    id: "area",
    displayName: "Area",
    extendedTerms: ["Mensuration"],
    directTerms: ["Area"],
  }),
];

const CLASS_CATALOG: Record<string, CatalogChapter[]> = {
  "8": CLASS_8_CHAPTERS,
};

const ALL_CLASS_LEVELS = ["7", "8", "9", "10", "11", "12"];

export function getAvailableClasses(): ClassOption[] {
  return ALL_CLASS_LEVELS.map((level) => ({
    level,
    enabled: level === "8",
    label: `Class ${level}`,
  }));
}

export function getChaptersForClass(classLevel: string): CatalogChapter[] {
  const normalized = classLevel.replace(/^class_?0?/i, "").trim();
  return CLASS_CATALOG[normalized] ?? [];
}

export function getChapterById(
  classLevel: string,
  chapterId: string
): CatalogChapter | undefined {
  return getChaptersForClass(classLevel).find((c) => c.id === chapterId);
}

export function classLevelToKb(classLevel: string): string {
  const n = classLevel.replace(/^class_?0?/i, "").trim();
  return `class_${n.padStart(2, "0")}`;
}

export function quickWorksheetTitle(
  classLevel: string,
  chapterNames: string[]
): string {
  const unique = [...new Set(chapterNames)];
  const label = `Class ${classLevel.replace(/^class_?0?/i, "")}`;
  if (!unique.length) return `${label} Worksheet`;
  if (unique.length <= 3) return `${label} — ${unique.join(", ")}`;
  return `${label} — ${unique.slice(0, 2).join(", ")} +${unique.length - 2} more`;
}
