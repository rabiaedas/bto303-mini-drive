import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'mini-drive-super-secret-jwt-token-2026-bto303'
);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Açık olan rotalar (Giriş zorunlu DEĞİL)
  if (
    pathname.startsWith('/giris') ||
    pathname.startsWith('/api/auth/login') ||
    pathname.startsWith('/api/auth/register') ||
    pathname.startsWith('/paylasim') ||
    (pathname.startsWith('/api/files/') && (pathname.includes('/download') || pathname.includes('/preview'))) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico')
  ) {
    return NextResponse.next();
  }

  // Çerezden token'ı al
  const token = request.cookies.get('minidrive_token')?.value;

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Oturum açmanız gerekmektedir.' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/giris', request.url));
  }

  try {
    await jwtVerify(token, JWT_SECRET);
    return NextResponse.next();
  } catch {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Geçersiz oturum.' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/giris', request.url));
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
