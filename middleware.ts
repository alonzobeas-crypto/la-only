import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { GATE_COOKIE } from '@/lib/gate';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sitePassword = process.env.SITE_PASSWORD;

  const isGateRoute = pathname === '/gate' || pathname === '/api/gate';

  if (sitePassword && !isGateRoute) {
    const cookie = request.cookies.get(GATE_COOKIE)?.value;
    if (cookie !== sitePassword) {
      if (pathname.startsWith('/api')) {
        return NextResponse.json({ error: 'Locked' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/gate', request.url));
    }
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
