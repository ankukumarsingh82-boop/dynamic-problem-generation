export function GenerateButton({
  disabled,
  loading,
  count,
  onClick,
}: {
  disabled: boolean;
  loading: boolean;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className="w-full rounded-xl bg-brand px-6 py-3.5 text-base font-semibold text-white shadow hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[14rem]"
    >
      {loading ? "Generating…" : `Generate ${count} question${count === 1 ? "" : "s"}`}
    </button>
  );
}
