import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  checkPassphrase,
  createSessionValue,
  verifyCsrfToken,
} from '@/lib/auth';
import { countLoginAttempts, recordLoginAttempt } from '@/lib/db/queries';

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map((p) => p.trim());
    return parts[parts.length - 1] || 'unknown';
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

export async function POST(request: Request) {
  const ip = clientIp(request);

  if ((await countLoginAttempts(ip, WINDOW_MS)) >= MAX_ATTEMPTS) {
    return NextResponse.redirect(new URL('/login?e=throttle', request.url), 303);
  }

  const form = await request.formData();
  const passphrase = String(form.get('passphrase') ?? '');
  const csrfToken = String(form.get('csrf_token') ?? '');
  const cookieStore = await cookies();
  const csrfCookie = cookieStore.get('csrf_token')?.value;

  if (!(await verifyCsrfToken(csrfToken, csrfCookie))) {
    return NextResponse.redirect(new URL('/login?e=csrf', request.url), 303);
  }

  if (!(await checkPassphrase(passphrase))) {
    await recordLoginAttempt(ip);
    return NextResponse.redirect(new URL('/login?e=1', request.url), 303);
  }

  const response = NextResponse.redirect(new URL('/chat', request.url), 303);
  response.cookies.set(SESSION_COOKIE, await createSessionValue(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  });
  return response;
}