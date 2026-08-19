import { NEIGHBORHOODS } from '@/lib/database.types';

export function NeighborhoodPills({
  active,
  onChange,
}: {
  active: string;
  onChange: (neighborhood: string) => void;
}) {
  const options = ['All', ...NEIGHBORHOODS];

  return (
    <div className="pills flex gap-1.5 overflow-x-auto px-[18px] pt-3 pb-1">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`flex-none px-3 py-1.5 border rounded-sm text-[11px] uppercase tracking-wide whitespace-nowrap transition-colors ${
            active === opt
              ? 'bg-red border-red text-white'
              : 'border-line text-text-dim hover:border-[#444] hover:text-text'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
