export type SortMode = 'nearest' | 'event' | 'rating' | 'open';

const LABELS: Record<SortMode, string> = {
  nearest: 'Nearest',
  event: 'Has event tonight',
  rating: 'Top rated',
  open: 'Open now',
};

export function SortRow({
  count,
  sort,
  onChange,
}: {
  count: number;
  sort: SortMode;
  onChange: (sort: SortMode) => void;
}) {
  return (
    <div className="flex justify-between items-center px-[18px] py-2.5 border-b border-line">
      <span className="text-[10px] text-text-faint uppercase tracking-wide">
        {count} spot{count === 1 ? '' : 's'} · sorted by {LABELS[sort].toLowerCase()}
      </span>
      <select
        value={sort}
        onChange={(e) => onChange(e.target.value as SortMode)}
        className="bg-transparent text-text-dim text-[11px] uppercase tracking-wide border-none focus:outline-none"
      >
        {(Object.keys(LABELS) as SortMode[]).map((key) => (
          <option key={key} value={key} className="bg-bg-card text-text">
            {LABELS[key]}
          </option>
        ))}
      </select>
    </div>
  );
}
