import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { laToday } from '@/lib/la-time';

/**
 * Nightly scraper — refreshes venue_daily_stats and pulls tonight's lineups from
 * external sources for venues that don't already have a community-submitted event.
 *
 * Runs at 2AM PST via Vercel Cron (see vercel.json). Protected by CRON_SECRET so it
 * can't be triggered by anyone who finds the URL.
 */

type ScrapedEvent = {
  title: string;
  description?: string;
  start_time?: string;
  cover?: string;
};

type BandsintownEvent = {
  lineup?: string[];
  title?: string;
  description?: string;
  datetime?: string;
  ticket_type?: string;
};

// Bandsintown's public event-search API keyed by venue name; swap in a real app_id
// (https://www.bandsintown.com/api/authenticate) and, for name-only search, a
// Songkick API key (https://www.songkick.com/api_key_requests) as those become available.
async function fetchBandsintownEvents(venueName: string, city = 'Los Angeles'): Promise<ScrapedEvent[]> {
  const appId = process.env.BANDSINTOWN_APP_ID;
  if (!appId) return [];

  try {
    const res = await fetch(
      `https://rest.bandsintown.com/venues/search?app_id=${appId}&name=${encodeURIComponent(venueName)}&city=${encodeURIComponent(city)}`,
      { next: { revalidate: 0 } }
    );
    if (!res.ok) return [];
    const venues = await res.json();
    const venueId = venues?.[0]?.id;
    if (!venueId) return [];

    const eventsRes = await fetch(
      `https://rest.bandsintown.com/venues/${venueId}/events?app_id=${appId}&date=today`,
      { next: { revalidate: 0 } }
    );
    if (!eventsRes.ok) return [];
    const events: BandsintownEvent[] = await eventsRes.json();

    return (events ?? []).map((e) => ({
      title: e.lineup?.join(', ') || e.title || 'Live music tonight',
      description: e.description ?? undefined,
      start_time: e.datetime
        ? new Date(e.datetime).toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' })
        : undefined,
      cover: e.ticket_type === 'RSVP' ? 'RSVP' : undefined,
    }));
  } catch {
    return [];
  }
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServiceClient();
  const today = laToday();

  const { data: venues, error: venuesError } = await supabase
    .from('venues')
    .select('id, name')
    .eq('approved', true);

  if (venuesError) {
    return NextResponse.json({ error: venuesError.message }, { status: 500 });
  }

  const { data: existingEvents } = await supabase
    .from('events')
    .select('venue_id')
    .eq('event_date', today);
  const venuesWithEvents = new Set((existingEvents ?? []).map((e: { venue_id: string }) => e.venue_id));

  let scraped = 0;
  for (const venue of venues ?? []) {
    if (venuesWithEvents.has(venue.id)) continue;

    const events = await fetchBandsintownEvents(venue.name);
    for (const e of events) {
      await supabase.from('events').insert({
        venue_id: venue.id,
        event_date: today,
        title: e.title,
        description: e.description ?? null,
        start_time: e.start_time ?? null,
        cover: e.cover ?? null,
        source: 'scraper',
      });
      scraped++;
    }
  }

  const { error: statsError } = await supabase.rpc('refresh_venue_daily_stats', { target_date: today });

  return NextResponse.json({
    ok: true,
    date: today,
    venuesChecked: venues?.length ?? 0,
    eventsScraped: scraped,
    statsRefreshError: statsError?.message ?? null,
  });
}
