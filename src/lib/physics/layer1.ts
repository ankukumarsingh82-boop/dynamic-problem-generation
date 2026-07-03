import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { PhysicsExamTier, PhysicsLayer1Question } from "@/physics/types";

const KB_ROOT = join(process.cwd(), "physgen-engine/layer1-kb/mechanics");

const TOPIC_DIRS: Record<string, string> = {
  "incline-friction": "incline-friction",
};

function inferExamTier(q: PhysicsLayer1Question): PhysicsExamTier | undefined {
  if (q.exam_tier) return q.exam_tier;
  const src = `${q.source} ${q.id}`.toUpperCase();
  if (src.includes("JEE ADVANCED") || src.includes("JEE_ADVANCED")) return "JEE_ADVANCED";
  if (src.includes("JEE MAIN") || src.includes("JEE_MAIN")) return "JEE_MAIN";
  if (src.includes("INPHO") || src.includes("IPHO")) return "INPHO";
  if (src.includes("CBSE") || src.includes("NCERT")) return "CBSE";
  if (src.includes("DEMO") || src.includes("SAMPLE")) return "JEE_ADVANCED";
  return undefined;
}

function matchesExamTier(q: PhysicsLayer1Question, tier: PhysicsExamTier): boolean {
  const qTier = inferExamTier(q);
  if (!qTier) return true;
  if (qTier === tier) return true;
  if (tier === "JEE_ADVANCED" && qTier === "JEE_MAIN") return true;
  if (tier === "JEE_MAIN" && qTier === "CBSE") return true;
  return false;
}

export function listLayer1Questions(opts: {
  topicSlug: string;
  examTier?: PhysicsExamTier;
}): PhysicsLayer1Question[] {
  const dirName = TOPIC_DIRS[opts.topicSlug];
  if (!dirName) return [];

  const dir = join(KB_ROOT, dirName);
  if (!existsSync(dir)) return [];

  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  const questions: PhysicsLayer1Question[] = [];

  for (const file of files) {
    const raw = JSON.parse(readFileSync(join(dir, file), "utf-8")) as PhysicsLayer1Question;
    if (opts.examTier && !matchesExamTier(raw, opts.examTier)) continue;
    questions.push({ ...raw, exam_tier: raw.exam_tier ?? inferExamTier(raw) });
  }

  return questions;
}

export function getLayer1Question(
  topicSlug: string,
  id: string
): PhysicsLayer1Question | null {
  return listLayer1Questions({ topicSlug }).find((q) => q.id === id) ?? null;
}

export function loadPpcfForQuestion(topicSlug: string, questionId: string): unknown | null {
  const subtopic = TOPIC_DIRS[topicSlug];
  if (!subtopic) return null;
  const path = join(
    process.cwd(),
    "physgen-engine/layer2-corpus/annotated/mechanics",
    `${questionId}.ppcf.json`
  );
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf-8"));
}
