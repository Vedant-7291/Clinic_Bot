import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/session-token';

const publicPaths = ['/login', '/api/auth/login', '/api/auth/session', '/api/auth/logout'];
const receptionistPages = ['/receptionist', '/patients', '/visits'];
const doctorOnlyPages = [
  '/',
  '/employees',
  '/inventory',
  '/price',
  '/reports',
  '/receptionists',
];

function isPathOrChild(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/login') {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const user = token ? verifySessionToken(token) : null;
    if (user) {
      return NextResponse.redirect(
        new URL(user.role === 'doctor' ? '/' : '/receptionist', request.url)
      );
    }
    return NextResponse.next();
  }
  if (publicPaths.includes(pathname) || isPathOrChild(pathname, '/api/webhook')) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = token ? verifySessionToken(token) : null;
  if (!user) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (pathname.startsWith('/api/')) {
    if (
      user.role !== 'doctor' &&
      (isPathOrChild(pathname, '/api/reports') ||
        isPathOrChild(pathname, '/api/users'))
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.next();
  }

  if (user.role === 'doctor') {
    if (isPathOrChild(pathname, '/receptionist')) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  if (pathname === '/') {
    return NextResponse.redirect(new URL('/receptionist', request.url));
  }
  if (doctorOnlyPages.some((route) => isPathOrChild(pathname, route))) {
    return NextResponse.redirect(new URL('/receptionist', request.url));
  }
  if (receptionistPages.some((route) => isPathOrChild(pathname, route))) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL('/receptionist', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.).*)', '/api/:path*'],
};
