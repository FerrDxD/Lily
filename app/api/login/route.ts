import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  checkPassphrase,
  createSessionValue,
} from '@/lib/auth';

export async function POST(request: Request) {
  const form = await request.formData();
  const passphrase = String(form.get('passphrase') ?? '');

  if (!(await checkPassphrase(passphrase))) {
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
