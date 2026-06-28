import type { KbBookWithChapters } from "@/lib/kb/client";

const selectClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function BookSelect({
  books,
  loading,
  value,
  onChange,
}: {
  books: KbBookWithChapters[];
  loading: boolean;
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">Book *</span>
      <select
        className={selectClass}
        value={value}
        disabled={loading}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{loading ? "Loading books…" : "Select a book"}</option>
        {books.map((b) => (
          <option key={b.document_id} value={b.document_id}>
            {b.source_book} ({b.class_level})
          </option>
        ))}
      </select>
    </label>
  );
}
