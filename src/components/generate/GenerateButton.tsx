export function GenerateButton({
  disabled,
  loading,
  onClick,
}: {
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className="w-full rounded-xl bg-brand py-3.5 text-base font-semibold text-white shadow disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? "Generating…" : "Generate Questions"}
    </button>
  );
}
