'use client';

import { useCallback, useEffect, useState } from 'react';
import { Splash } from '@/components/Splash';
import { Header } from '@/components/Header';
import { NeighborhoodPills } from '@/components/NeighborhoodPills';
import { SortRow, type SortMode } from '@/components/SortRow';
import { VenueCard, type EnrichedVenue } from '@/components/VenueCard';
import { VenueDetail } from '@/components/VenueDetail';
import { SubmitModal } from '@/components/SubmitModal';
import { useGeolocation } from '@/hooks/useGeolocation';

export function AppShell() {
  const { lat, lng, label } = useGeolocation();
  const [neighborhood, setNeighborhood] = useState('All');
  const [sort, setSort] = useState<SortMode>('nearest');
  const [venues, setVenues] = useState<EnrichedVenue[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);

  const loadVenues = useCallback(() => {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      neighborhood,
      sort,
    });
    fetch(`/api/venues?${params}`)
      .then((r) => r.json())
      .then((json) => setVenues(json.venues ?? []));
  }, [lat, lng, neighborhood, sort]);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  return (
    <div className="max-w-[430px] mx-auto min-h-screen bg-bg relative border-x border-line">
      <Splash />

      <Header locationLabel={label} />
      <NeighborhoodPills active={neighborhood} onChange={setNeighborhood} />
      <SortRow count={venues.length} sort={sort} onChange={setSort} />

      <div>
        {venues.map((v) => (
          <VenueCard key={v.id} venue={v} onClick={() => setSelectedVenueId(v.id)} />
        ))}
      </div>

      <button
        onClick={() => setSubmitOpen(true)}
        className="fixed bottom-5 right-[calc(50%-215px+20px)] max-[470px]:right-5 w-[52px] h-[52px] rounded-full bg-red text-white flex items-center justify-center text-2xl shadow-[0_4px_16px_rgba(229,62,62,0.4)] z-20"
      >
        +
      </button>

      {selectedVenueId && (
        <VenueDetail venueId={selectedVenueId} onClose={() => setSelectedVenueId(null)} />
      )}

      {submitOpen && (
        <SubmitModal
          venues={venues}
          onClose={() => setSubmitOpen(false)}
          onSubmitted={loadVenues}
        />
      )}
    </div>
  );
}
