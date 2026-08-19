import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// POST /api/comments/[id]/flag — flag a comment; auto-hides at 3 flags via DB trigger
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const { error } = await supabase.from('flags').insert({ comment_id: id, user_id: user.id });

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'You already flagged this comment' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
