"use client";

import { useEffect, useState } from "react";
import { MathText } from "@/components/MathText";

interface DraftRow {
  id: string;
  body: string;
  status: string;
  difficulty: string;
  createdAt: string;
}

export default function TeacherReviewPage() {
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/generation/drafts?status=PENDING");
    const data = (await res.json()) as { drafts?: DraftRow[] };
    setDrafts(data.drafts ?? []);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (id: string, status: "APPROVED" | "REJECTED") => {
    await fetch("/api/generation/drafts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    void load();
  };

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-xl font-bold">Review Generated Drafts</h1>
      {loading && <p className="text-slate-500">Loading…</p>}
      {!loading && drafts.length === 0 && (
        <p className="text-slate-500">No pending drafts.</p>
      )}
      <ul className="space-y-4">
        {drafts.map((d) => (
          <li key={d.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{d.difficulty} · {d.status}</p>
            <p className="mt-2 text-sm">
              <MathText text={d.body} />
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => void updateStatus(d.id, "APPROVED")}
                className="rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => void updateStatus(d.id, "REJECTED")}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white"
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
