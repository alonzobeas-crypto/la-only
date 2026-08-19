import type { Venue } from '@/lib/database.types';

export type EnrichedVenue = Venue & {
  distance_km: number;
  tonightEvent: { title: string; description: string | null; start_time: string | null; cover: string | null } | null;
  upvotes: number;
  downvotes: number;
  openNow: boolean | null;
};

function formatDistance(km: number) {
  const miles = km * 0.621371;
  return `${miles.toFixed(1)} mi`;
}

export function VenueCard({ venue, onClick }: { venue: EnrichedVenue; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className="border-b border-line px-[18px] py-3.5 cursor-pointer hover:bg-bg-card transition-colors"
    >
      <div className="flex justify-between items-start gap-2.5">
        <div>
          <div className="font-display text-[22px] leading-none tracking-wide">{venue.name}</div>
          <div className="text-[10px] text-text-dim uppercase tracking-wide mt-1">{venue.neighborhood}</div>
        </div>
        <div className="text-[11px] text-text-dim text-right flex-shrink-0">
          <span className="text-text font-semibold">{formatDistance(venue.distance_km)}</span>
        </div>
      </div>

      {venue.tonightEvent ? (
        <div className="mt-2 px-2.5 py-2 bg-bg-card-hi border-l-2 border-red text-[11px] leading-relaxed">
          <span className="block text-red uppercase tracking-wide text-[9px] mb-0.5">Tonight</span>
          {venue.tonightEvent.title}
          {venue.tonightEvent.start_time ? ` — doors ${venue.tonightEvent.start_time}` : ''}
          {venue.tonightEvent.cover ? `, ${venue.tonightEvent.cover}` : ''}
        </div>
      ) : (
        <div className="text-[10px] text-text-faint uppercase tracking-wide mt-2">No lineup posted yet</div>
      )}

      <div className="flex gap-1.5 mt-2 flex-wrap">
        {venue.tags.map((tag) => (
          <span key={tag} className="text-[9px] px-1.5 py-0.5 border border-line text-text-faint uppercase tracking-wide rounded-sm">
            {tag}
          </span>
        ))}
        {venue.openNow !== null && (
          <span
            className={`text-[9px] px-1.5 py-0.5 border uppercase tracking-wide rounded-sm ${
              venue.openNow ? 'text-green border-green' : 'border-line text-text-faint'
            }`}
          >
            {venue.openNow ? 'Open now' : 'Closed'}
          </span>
        )}
      </div>
    </div>
  );
}
