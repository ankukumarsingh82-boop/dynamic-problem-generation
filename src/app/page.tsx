import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-bold text-slate-900">Vedora Worksheet Generator</h1>
      <p className="text-center text-slate-600">
        Generate curriculum-grounded math questions from your live Knowledge Base.
      </p>
      <Link
        href="/teacher/generate"
        className="rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow hover:opacity-90"
      >
        Generate Questions
      </Link>
      <Link href="/teacher/review" className="text-sm text-brand underline">
        Review pending drafts
      </Link>
    </main>
  );
}
