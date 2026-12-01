import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { laToday } from '@/lib/la-time';
import { isOpenNow } from '@/lib/hours';
import type { Venue, VenueWithDistance } from '@/lib/database.types';

const DEFAULT_ZIP_COORDS = { lat: 34.1101, lng: -118.1958 }; // 90042 (Highland Park) fallback

// GET /api/venues?lat=&lng=&neighborhood=&sort=nearest|event|rating|open
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const params = request.nextUrl.searchParams;

  const lat = parseFloat(params.get('lat') ?? '') || DEFAULT_ZIP_COORDS.lat;
  const lng = parseFloat(params.get('lng') ?? '') || DEFAULT_ZIP_COORDS.lng;
  const neighborhood = params.get('neighborhood');
  const sort = params.get('sort') ?? 'nearest';

  const { data: near, error } = await supabase.rpc('venues_near', {
    p_lat: lat,
    p_lng: lng,
    p_radius_km: 40,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let venues = near as VenueWithDistance[];
  if (neighborhood && neighborhood !== 'All') {
    venues = venues.filter((v) => v.neighborhood === neighborhood);
  }

  const venueIds = venues.map((v) => v.id);
  const today = laToday();

  const [{ data: events }, { data: votes }] = await Promise.all([
    supabase.from('events').select('venue_id, title, description, start_time, cover').eq('event_date', today).in('venue_id', venueIds),
    supabase.from('votes').select('venue_id, vote_type').in('venue_id', venueIds),
  ]);

  const eventByVenue = new Map(events?.map((e) => [e.venue_id, e]) ?? []);
  const votesByVenue = new Map<string, { up: number; down: number }>();
  for (const v of votes ?? []) {
    const entry = votesByVenue.get(v.venue_id) ?? { up: 0, down: 0 };
    if (v.vote_type === 'up') entry.up++;
    else entry.down++;
    votesByVenue.set(v.venue_id, entry);
  }

  let enriched = venues.map((v) => {
    const tally = votesByVenue.get(v.id) ?? { up: 0, down: 0 };
    return {
      ...v,
      tonightEvent: eventByVenue.get(v.id) ?? null,
      upvotes: tally.up,
      downvotes: tally.down,
      openNow: isOpenNow(v.hours),
    };
  });

  if (sort === 'event') {
    enriched = enriched
      .filter((v) => v.tonightEvent)
      .concat(enriched.filter((v) => !v.tonightEvent));
  } else if (sort === 'rating') {
    enriched.sort((a, b) => (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes));
  } else if (sort === 'open') {
    enriched = enriched.filter((v) => v.openNow !== false);
  }
  // 'nearest' is already the default order from venues_near()

  return NextResponse.json({ venues: enriched });
}

// POST /api/venues — community submits a new spot (auth required)
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const body = await request.json();
  const { name, neighborhood, address, lat, lng, hours, cover, tags } = body as Partial<Venue>;

  if (!name || !neighborhood || !address || typeof lat !== 'number' || typeof lng !== 'number') {
    return NextResponse.json({ error: 'name, neighborhood, address, lat, lng are required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('venues')
    .insert({
      name,
      neighborhood,
      address,
      lat,
      lng,
      hours: hours ?? null,
      cover: cover ?? null,
      tags: tags ?? [],
      submitted_by: user.id,
      approved: true,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ venue: data }, { status: 201 });
}
