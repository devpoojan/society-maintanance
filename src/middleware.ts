import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextRequest, NextResponse } from 'next/server';

const handleI18nRouting = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Extract locale-free path
  const segments = pathname.split('/');
  const hasLocale = routing.locales.includes(segments[1] as any);
  const locale = hasLocale ? segments[1] : routing.defaultLocale;
  const pathWithoutLocale = hasLocale
    ? '/' + segments.slice(2).join('/')
    : pathname;

  const userRole = request.cookies.get('user_role')?.value;

  // Guard Admin routes
  if (pathWithoutLocale.startsWith('/admin')) {
    if (!userRole) {
      const loginUrl = new URL(`/${locale}/auth/login`, request.url);
      return NextResponse.redirect(loginUrl);
    }
    if (userRole !== 'ADMIN') {
      const memberUrl = new URL(`/${locale}/member/dashboard`, request.url);
      return NextResponse.redirect(memberUrl);
    }
  }

  // Guard Member routes
  if (pathWithoutLocale.startsWith('/member')) {
    if (!userRole) {
      const loginUrl = new URL(`/${locale}/auth/login`, request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // If logged in, redirect away from login page
  if (pathWithoutLocale === '/auth/login' && userRole) {
    const dest = userRole === 'ADMIN' ? `/${locale}/admin/dashboard` : `/${locale}/member/dashboard`;
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: ['/', '/(gu|en)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)'],
};
