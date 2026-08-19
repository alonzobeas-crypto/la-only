import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// POST /api/venues/[id]/vote { vote_type: 'up' | 'down' | null } — null removes the vote
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const { vote_type } = await request.json();

  if (vote_type === null) {
    const { error } = await supabase.from('votes').delete().eq('venue_id', id).eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ vote: null });
  }

  if (vote_type !== 'up' && vote_type !== 'down') {
    return NextResponse.json({ error: "vote_type must be 'up', 'down', or null" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('votes')
    .upsert({ venue_id: id, user_id: user.id, vote_type }, { onConflict: 'venue_id,user_id' })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ vote: data });
}
