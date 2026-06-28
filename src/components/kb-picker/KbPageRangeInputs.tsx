const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export type PageMode = "single" | "range";

export function KbPageRangeInputs({
  pageMode,
  onPageModeChange,
  pageNumber,
  onPageNumberChange,
  pageFrom,
  onPageFromChange,
  pageTo,
  onPageToChange,
}: {
  pageMode: PageMode;
  onPageModeChange: (mode: PageMode) => void;
  pageNumber: string;
  onPageNumberChange: (value: string) => void;
  pageFrom: string;
  onPageFromChange: (value: string) => void;
  pageTo: string;
  onPageToChange: (value: string) => void;
}) {
  return (
    <>
      <fieldset className="text-sm">
        <legend className="mb-2 font-medium text-slate-700">Page selection</legend>
        <div className="flex gap-4">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="pageMode"
              checked={pageMode === "single"}
              onChange={() => onPageModeChange("single")}
              className="text-brand focus:ring-brand/20"
            />
            Single page
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="pageMode"
              checked={pageMode === "range"}
              onChange={() => onPageModeChange("range")}
              className="text-brand focus:ring-brand/20"
            />
            Page range
          </label>
        </div>
      </fieldset>

      {pageMode === "single" ? (
        <label className="block text-sm">
          <span className="mb-1 font-medium text-slate-700">Page number</span>
          <input
            type="number"
            min={1}
            className={inputClass}
            value={pageNumber}
            onChange={(e) => onPageNumberChange(e.target.value)}
            placeholder="e.g. 12"
          />
        </label>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 font-medium text-slate-700">Page from</span>
            <input
              type="number"
              min={1}
              className={inputClass}
              value={pageFrom}
              onChange={(e) => onPageFromChange(e.target.value)}
              placeholder="e.g. 10"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 font-medium text-slate-700">Page to</span>
            <input
              type="number"
              min={1}
              className={inputClass}
              value={pageTo}
              onChange={(e) => onPageToChange(e.target.value)}
              placeholder="e.g. 14"
            />
          </label>
        </div>
      )}
    </>
  );
}

export { inputClass as kbInputClass };
