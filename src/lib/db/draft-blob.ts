import { get, list, put } from "@vercel/blob";
import { isBlobPersistEnabled } from "@/lib/db/worksheet-blob";

export type MathDraftReviewRow = {
  id: string;
  body: string;
  answer: string;
  status: string;
  difficulty: string;
  createdAt: string;
  questionType: string;
  options: { key: string; text: string }[] | null;
  correctOption: string | null;
  solutionSteps: string[];
  documentId: string;
  chapterNumber: number;
  validation: Record<string, unknown> | null;
};

export type PhysicsDraftReviewRow = {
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
};

const MATH_PREFIX = "drafts/math/";
const PHYSICS_PREFIX = "drafts/physics/";

function mathPathname(id: string): string {
  return `${MATH_PREFIX}${id}.json`;
}

function physicsPathname(id: string): string {
  return `${PHYSICS_PREFIX}${id}.json`;
}

async function readBlobJson<T>(pathname: string): Promise<T | null> {
  try {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    const text = await new Response(result.stream).text();
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function listDraftsByPrefix<T extends { status: string; createdAt: string }>(
  prefix: string,
  status?: "PENDING" | "APPROVED" | "REJECTED"
): Promise<T[]> {
  const { blobs } = await list({ prefix, limit: 100 });
  const drafts: T[] = [];

  for (const blob of blobs) {
    const row = await readBlobJson<T>(blob.pathname);
    if (!row) continue;
    if (status && row.status !== status) continue;
    drafts.push(row);
  }

  return drafts
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 50);
}

export async function blobSaveMathDraft(draft: MathDraftReviewRow): Promise<void> {
  await put(mathPathname(draft.id), JSON.stringify(draft), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

export async function blobListMathDrafts(
  status?: "PENDING" | "APPROVED" | "REJECTED"
): Promise<MathDraftReviewRow[]> {
  return listDraftsByPrefix<MathDraftReviewRow>(MATH_PREFIX, status);
}

export async function blobUpdateMathDraftStatus(
  id: string,
  status: "APPROVED" | "REJECTED" | "PENDING"
): Promise<MathDraftReviewRow | null> {
  const draft = await readBlobJson<MathDraftReviewRow>(mathPathname(id));
  if (!draft) return null;
  const updated = { ...draft, status };
  await blobSaveMathDraft(updated);
  return updated;
}

export async function blobSavePhysicsDraft(draft: PhysicsDraftReviewRow): Promise<void> {
  await put(physicsPathname(draft.id), JSON.stringify(draft), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

export async function blobListPhysicsDrafts(
  status?: "PENDING" | "APPROVED" | "REJECTED"
): Promise<PhysicsDraftReviewRow[]> {
  return listDraftsByPrefix<PhysicsDraftReviewRow>(PHYSICS_PREFIX, status);
}

export async function blobUpdatePhysicsDraftStatus(
  id: string,
  status: "APPROVED" | "REJECTED"
): Promise<PhysicsDraftReviewRow | null> {
  const draft = await readBlobJson<PhysicsDraftReviewRow>(physicsPathname(id));
  if (!draft) return null;
  const updated = { ...draft, status };
  await blobSavePhysicsDraft(updated);
  return updated;
}