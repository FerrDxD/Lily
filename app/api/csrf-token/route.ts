import { NextResponse } from 'next/server';
import { generateCsrfToken } from '@/lib/auth';

// Endpoint untuk mendapatkan CSRF token dan menyetel cookie.
// Dipanggil oleh halaman login sebelum menampilkan form.
export async function GET() {
  const csrfToken = generateCsrfToken();
  const response = NextResponse.json({ csrfToken });
  response.cookies.set('csrf_token', csrfToken, {
    httpOnly: false, // dibutuhkan oleh form client-side
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 15, // 15 menit
  });
  return response;
}