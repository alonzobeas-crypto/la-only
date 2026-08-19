import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { laToday } from '@/lib/la-time';
import { isOpenNow } from '@/lib/hours';

// GET /api/venues/[id] — full detail: venue, tonight's lineup, vote tally
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const today = laToday();

  const [{ data: venue, error: venueError }, { data: events }, { data: votes }] = await Promise.all([
    supabase.from('venues').select('*').eq('id', id).single(),
    supabase.from('events').select('*').eq('venue_id', id).eq('event_date', today),
    supabase.from('votes').select('vote_type').eq('venue_id', id),
  ]);

  if (venueError || !venue) {
    return NextResponse.json({ error: 'Venue not found' }, { status: 404 });
  }

  const upvotes = votes?.filter((v) => v.vote_type === 'up').length ?? 0;
  const downvotes = votes?.filter((v) => v.vote_type === 'down').length ?? 0;

  return NextResponse.json({
    venue: { ...venue, openNow: isOpenNow(venue.hours) },
    tonightEvents: events ?? [],
    upvotes,
    downvotes,
  });
}
