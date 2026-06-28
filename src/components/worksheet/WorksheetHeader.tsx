"use client";

export function WorksheetHeader({
  title,
  classLevel,
  subject,
  isEditing,
  saving,
  onEdit,
  onSave,
  onCancel,
  onTitleChange,
}: {
  title: string;
  classLevel?: string | null;
  subject?: string | null;
  isEditing: boolean;
  saving: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onTitleChange: (v: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {isEditing ? (
            <input
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-lg font-semibold text-slate-900"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
            />
          ) : (
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {classLevel && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                {classLevel}
              </span>
            )}
            {subject && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                {subject}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={onSave}
                className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <span aria-hidden>✎</span> Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
