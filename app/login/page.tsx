import { cookies } from 'next/headers';
import { LoginForm } from '@/components/login-form';
import { CHARACTER_NAME, CHARACTER_TAGLINE } from '@/lib/brand';
import { generateCsrfToken } from '@/lib/auth';

// searchParams dipakai untuk pesan error; biarkan route ini dirender saat request.
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  const { e } = await searchParams;

  // Generate CSRF token dan simpan sebagai cookie (bukan httpOnly agar
  // form client bisa membacanya dan menyertakannya dalam request POST).
  const cookieStore = await cookies();
  const csrfToken = generateCsrfToken();
  cookieStore.set('csrf_token', csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 15, // 15 menit
  });

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-6 pt-safe pb-safe">
      <div className="flex w-full max-w-[342px] flex-col items-center">
        <div className="mb-10 flex flex-col items-center">
          <div className="relative mb-6 flex h-6 w-6 items-center justify-center">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            <span className="absolute h-6 w-6 rounded-full bg-accent opacity-20" />
          </div>
          <h1 className="text-center text-hero font-medium tracking-wide text-ink font-display">
            {CHARACTER_NAME}
          </h1>
          <p className="mt-2 text-center text-meta tracking-wider text-ink-muted">
            {CHARACTER_TAGLINE}
          </p>
        </div>

        <LoginForm
          hasError={e === 'csrf' ? 'csrf' : (e ?? null)}
          csrfToken={csrfToken}
        />

        <p className="mt-10 text-center text-caption leading-relaxed text-ink-muted">
          satu passphrase, satu ruang. tidak ada akun lain di sini.
        </p>
      </div>
    </main>
  );
}