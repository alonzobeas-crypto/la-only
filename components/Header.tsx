export function Header({ locationLabel }: { locationLabel: string }) {
  return (
    <header className="sticky top-0 z-10 bg-bg/92 backdrop-blur-sm border-b border-line px-[18px] pt-4 pb-3">
      <div className="flex justify-between items-baseline">
        <div className="font-display text-[26px] leading-none">
          LA<span className="text-red">-</span><span className="text-red">ONLY</span>
        </div>
        <div className="text-[10px] text-text-dim uppercase tracking-wide flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-green inline-block" />
          {locationLabel}
        </div>
      </div>
      <div className="text-[10px] text-text-faint uppercase tracking-widest mt-0.5">
        Tonight in Los Angeles
      </div>
    </header>
  );
}
