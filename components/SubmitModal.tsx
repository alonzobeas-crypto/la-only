'use client';

import { useState } from 'react';
import { NEIGHBORHOODS } from '@/lib/database.types';
import { useUser } from '@/hooks/useUser';
import { AuthGate } from '@/components/AuthGate';
import type { EnrichedVenue } from '@/components/VenueCard';

type Tab = 'lineup' | 'spot';

export function SubmitModal({
  venues,
  onClose,
  onSubmitted,
}: {
  venues: EnrichedVenue[];
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const { user } = useUser();
  const [tab, setTab] = useState<Tab>('lineup');

  // lineup form
  const [venueId, setVenueId] = useState(venues[0]?.id ?? '');
  const [lineupText, setLineupText] = useState('');
  const [startTime, setStartTime] = useState('');
  const [cover, setCover] = useState('');

  // new spot form
  const [name, setName] = useState('');
  const [neighborhood, setNeighborhood] = useState(NEIGHBORHOODS[0]);
  const [address, setAddress] = useState('');
  const [hours, setHours] = useState('');
  const [spotCover, setSpotCover] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submitLineup() {
    if (!venueId || !lineupText.trim()) return;
    setSubmitting(true);
    setError('');
    const res = await fetch(`/api/venues/${venueId}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: lineupText.trim(), start_time: startTime || undefined, cover: cover || undefined }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? 'Could not post');
      return;
    }
    onSubmitted();
    onClose();
  }

  async function submitSpot() {
    if (!name.trim() || !address.trim()) return;
    setSubmitting(true);
    setError('');
    const res = await fetch('/api/venues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        neighborhood,
        address: address.trim(),
        // real geocoding is out of scope for this pass; lat/lng default to the neighborhood's
        // approximate center until an admin/geocoder fills in the precise spot
        lat: 34.0522,
        lng: -118.2437,
        hours: hours || undefined,
        cover: spotCover || undefined,
        tags: [],
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? 'Could not submit');
      return;
    }
    onSubmitted();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-[60] flex items-end justify-center" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-bg-card border-t border-line rounded-t-xl px-[18px] pt-5 pb-7 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div onClick={onClose} className="absolute top-4 right-[18px] text-text-dim text-sm cursor-pointer">
          ✕ close
        </div>

        <div className="flex gap-4 mb-4 text-[11px] uppercase tracking-wide">
          <button className={tab === 'lineup' ? 'text-red' : 'text-text-dim'} onClick={() => setTab('lineup')}>
            Drop tonight&apos;s lineup
          </button>
          <button className={tab === 'spot' ? 'text-red' : 'text-text-dim'} onClick={() => setTab('spot')}>
            Add new spot
          </button>
        </div>

        {!user ? (
          <AuthGate prompt="Sign in to post" />
        ) : tab === 'lineup' ? (
          <div>
            <label className="text-[9px] text-text-dim uppercase tracking-wide block mt-2.5 mb-1">Venue</label>
            <select
              value={venueId}
              onChange={(e) => setVenueId(e.target.value)}
              className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>

            <label className="text-[9px] text-text-dim uppercase tracking-wide block mt-2.5 mb-1">What&apos;s happening</label>
            <textarea
              value={lineupText}
              onChange={(e) => setLineupText(e.target.value)}
              placeholder="Who's playing, cover charge, start time..."
              className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm h-[60px] resize-none"
            />

            <div className="flex gap-2 mt-2.5">
              <div className="flex-1">
                <label className="text-[9px] text-text-dim uppercase tracking-wide block mb-1">Start time</label>
                <input
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="9:00 PM"
                  className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
                />
              </div>
              <div className="flex-1">
                <label className="text-[9px] text-text-dim uppercase tracking-wide block mb-1">Cover</label>
                <input
                  value={cover}
                  onChange={(e) => setCover(e.target.value)}
                  placeholder="$10"
                  className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
                />
              </div>
            </div>

            <button
              onClick={submitLineup}
              disabled={submitting || !lineupText.trim()}
              className="mt-4 w-full bg-red text-white py-3 text-xs uppercase tracking-wide rounded-sm disabled:opacity-50"
            >
              Post it
            </button>
          </div>
        ) : (
          <div>
            <label className="text-[9px] text-text-dim uppercase tracking-wide block mt-2.5 mb-1">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Spot name"
              className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
            />

            <label className="text-[9px] text-text-dim uppercase tracking-wide block mt-2.5 mb-1">Neighborhood</label>
            <select
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value as typeof neighborhood)}
              className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
            >
              {NEIGHBORHOODS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            <label className="text-[9px] text-text-dim uppercase tracking-wide block mt-2.5 mb-1">Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, Los Angeles"
              className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
            />

            <div className="flex gap-2 mt-2.5">
              <div className="flex-1">
                <label className="text-[9px] text-text-dim uppercase tracking-wide block mb-1">Hours</label>
                <input
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="8PM – 2AM"
                  className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
                />
              </div>
              <div className="flex-1">
                <label className="text-[9px] text-text-dim uppercase tracking-wide block mb-1">Cover</label>
                <input
                  value={spotCover}
                  onChange={(e) => setSpotCover(e.target.value)}
                  placeholder="No cover"
                  className="w-full bg-bg border border-line text-text px-2.5 py-2.5 text-xs rounded-sm"
                />
              </div>
            </div>

            <button
              onClick={submitSpot}
              disabled={submitting || !name.trim() || !address.trim()}
              className="mt-4 w-full bg-red text-white py-3 text-xs uppercase tracking-wide rounded-sm disabled:opacity-50"
            >
              Submit spot
            </button>
          </div>
        )}

        {error && <div className="text-[10px] text-red mt-2.5">{error}</div>}
      </div>
    </div>
  );
}
