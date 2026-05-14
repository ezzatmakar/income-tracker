export function YearSelector({
  year,
  onChange,
}: {
  year: number;
  onChange: (year: number) => void;
}) {
  const current = new Date().getUTCFullYear();
  const years = [current - 2, current - 1, current, current + 1];
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
      {years.map((y) => (
        <button
          key={y}
          onClick={() => onChange(y)}
          className={
            "px-3 py-1.5 text-sm rounded-md font-medium transition " +
            (y === year
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100")
          }
        >
          {y}
        </button>
      ))}
    </div>
  );
}
