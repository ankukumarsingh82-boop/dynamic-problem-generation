import Link from "next/link";

function BooksIcon() {
  return (
    <svg
      className="h-7 w-7"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path
        d="M4 19.5A2.5 2.5 0 016.5 17H20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8 7h8M8 11h6" strokeLinecap="round" />
    </svg>
  );
}

export function KbPickerPromo() {
  return (
    <Link
      href="/teacher/kb-picker"
      className="group card-lift home-enter home-enter-delay-4 flex flex-col gap-4 rounded-2xl border border-kb/20 border-l-4 border-l-kb bg-gradient-to-r from-kb-soft/60 to-white p-6 shadow-sm hover:border-kb/30 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kb/40 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-kb-soft text-kb-700 transition-transform duration-200 group-hover:scale-110">
          <BooksIcon />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">KB Picker</h3>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
            <span className="rounded-full bg-white px-2.5 py-0.5 shadow-sm">
              Book
            </span>
            <span aria-hidden className="text-slate-300">
              →
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 shadow-sm">
              Chapter
            </span>
            <span aria-hidden className="text-slate-300">
              →
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 shadow-sm">
              Questions
            </span>
          </div>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
            Browse book → chapter → exercise questions from your live curriculum
            library. Pin any question as a generation reference.
          </p>
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-kb px-5 py-2.5 text-sm font-semibold text-white shadow transition group-hover:opacity-90 sm:self-center">
        Open KB Picker
        <span aria-hidden className="ml-1 transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}
