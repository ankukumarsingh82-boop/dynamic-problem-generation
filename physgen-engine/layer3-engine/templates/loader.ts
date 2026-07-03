import type { ReasoningTemplate } from "../../src/types/ppcf.js";
import accelerationDown from "../../layer2-corpus/templates/mechanics/mech-incline-acceleration-down-v1.json";
import staticCheck from "../../layer2-corpus/templates/mechanics/mech-incline-static-check-v1.json";
import criticalAngle from "../../layer2-corpus/templates/mechanics/mech-incline-critical-angle-v1.json";
import motionUp from "../../layer2-corpus/templates/mechanics/mech-incline-motion-up-v1.json";
import projectile from "../../layer2-corpus/templates/mechanics/mech-projectile-motion-v1.json";
import pulley from "../../layer2-corpus/templates/mechanics/mech-pulley-systems-v1.json";

const ALL: ReasoningTemplate[] = [
  accelerationDown,
  staticCheck,
  criticalAngle,
  motionUp,
  projectile,
  pulley,
] as ReasoningTemplate[];

export function listTemplates(filter?: {
  topic?: string;
  exam_tier?: string;
  generatable_only?: boolean;
}): ReasoningTemplate[] {
  return ALL.filter((t) => {
    if (filter?.generatable_only && t.generatable === false) return false;
    if (filter?.topic && !t.topics.includes(filter.topic)) return false;
    if (
      filter?.exam_tier &&
      !t.exam_tiers.includes(filter.exam_tier as ReasoningTemplate["exam_tiers"][number])
    )
      return false;
    return true;
  });
}

export function listGeneratableTemplates(topic?: string): ReasoningTemplate[] {
  return listTemplates({ topic, generatable_only: true });
}

export function getTemplate(id: string): ReasoningTemplate | undefined {
  if (id === "mech-incline-friction-v1") {
    return ALL.find((t) => t.id === "mech-incline-acceleration-down-v1") ?? ALL.find((t) => t.id === id);
  }
  return ALL.find((t) => t.id === id);
}

export function pickRandomGeneratableTemplate(topic?: string): ReasoningTemplate | undefined {
  const pool = listGeneratableTemplates(topic);
  if (!pool.length) return undefined;
  return pool[Math.floor(Math.random() * pool.length)];
}
