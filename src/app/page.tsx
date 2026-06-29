import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900">Vedora Worksheet Generator</h1>
        <p className="mt-2 text-slate-600">
          Generate curriculum-grounded math questions from your live Knowledge Base.
        </p>
      </div>

      <div className="flex w-full flex-col gap-3">
        <Link
          href="/teacher/generate"
          className="rounded-xl bg-brand px-6 py-3 text-center font-semibold text-white shadow hover:opacity-90"
        >
          Generate Questions
        </Link>
        <Link
          href="/teacher/kb-picker"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-700 shadow-sm transition hover:border-brand/30 hover:text-brand"
        >
          <span aria-hidden>📚</span>
          KB Picker
        </Link>
        <Link
          href="/teacher/quick-worksheet"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-700 shadow-sm transition hover:border-brand/30 hover:text-brand"
        >
          Quick Worksheet
        </Link>
      </div>

      <Link href="/teacher/review" className="text-sm text-brand underline">
        Review pending drafts
      </Link>
    </main>
  );
}
