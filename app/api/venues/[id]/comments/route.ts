import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { laToday } from '@/lib/la-time';

// GET /api/venues/[id]/comments?archive=true — today's thread, or the full past-nights archive
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const archive = request.nextUrl.searchParams.get('archive') === 'true';

  let query = supabase
    .from('comments')
    .select('id, venue_id, user_id, body, comment_date, created_at, profiles(handle)')
    .eq('venue_id', id)
    .eq('hidden', false)
    .order('created_at', { ascending: archive ? false : true });

  if (!archive) {
    query = query.eq('comment_date', laToday());
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ comments: data });
}

// POST /api/venues/[id]/comments — post a comment (auth required, 280 char cap, 5/user/venue/night max)
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const body = await request.json();
  const text = (body?.body ?? '').toString().trim();

  if (!text) {
    return NextResponse.json({ error: 'Comment cannot be empty' }, { status: 400 });
  }
  if (text.length > 280) {
    return NextResponse.json({ error: 'Comments are capped at 280 characters' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('comments')
    .insert({ venue_id: id, user_id: user.id, body: text })
    .select('id, venue_id, user_id, body, comment_date, created_at, profiles(handle)')
    .single();

  if (error) {
    // the comments_before_insert_trigger raises this when the 5/night cap is hit
    if (error.message.includes('Comment limit reached')) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ comment: data }, { status: 201 });
}
