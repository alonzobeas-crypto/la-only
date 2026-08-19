'use client';

import { useEffect, useState } from 'react';

// 90042 (Highland Park) — the default fallback when GPS is denied/unavailable.
const FALLBACK = { lat: 34.1101, lng: -118.1958, label: '90042' };

export function useGeolocation() {
  const [coords, setCoords] = useState(FALLBACK);
  const [usingGps, setUsingGps] = useState(false);

  useEffect(() => {
    if (!('geolocation' in navigator)) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'Nearby' });
        setUsingGps(true);
      },
      () => {
        // denied or unavailable — fallback stays in place
      },
      { timeout: 8000 }
    );
  }, []);

  return { ...coords, usingGps };
}
