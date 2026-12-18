import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_ROUTES = ['/login', '/register', '/auth/callback', '/auth/verify-success'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }

  // Redirect the root landing page to the user's saved language.
  if (pathname === '/') {
    const locale = request.cookies.get('bagdja_console_locale')?.value;
    const targetLocale = locale === 'id' ? 'id' : 'en';
    return NextResponse.redirect(new URL(`/${targetLocale}`, request.url));
  }

  // Keep direct /en and /id visits in sync with the saved landing preference.
  if (pathname === '/en' || pathname === '/id') {
    const locale = pathname.slice(1);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-bagdja-console-locale', locale);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.cookies.set('bagdja_console_locale', locale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
    return response;
  }

  // Check for access token in cookies
  // We use httpOnly cookies for security (XSS protection)
  const accessToken = request.cookies.get('bagdja_auth_token')?.value;

  // If no token and trying to access protected route, redirect to login
  if (!accessToken && pathname.startsWith('/dashboard')) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};

