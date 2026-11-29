'use client';

import { useEffect, useState } from 'react';
import { IconEye, IconEyeOff } from '@/components/icon';

export function LoginForm({
  hasError,
}: {
  hasError: string | null;
}) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [csrfLoaded, setCsrfLoaded] = useState(false);

  // Ambil CSRF token dari route handler saat komponen montir.
  useEffect(() => {
    fetch('/api/csrf-token')
      .then((res) => res.json())
      .then((data) => {
        setCsrfToken(data.csrfToken);
        setCsrfLoaded(true);
      })
      .catch(() => {
        // Jika gagal, tetap lanjutkan tanpa CSRF (form akan ditolak server)
        setCsrfLoaded(true);
      });
  }, []);

  return (
    <form
      action="/api/login"
      method="post"
      onSubmit={() => setBusy(true)}
      className="flex w-full flex-col gap-4"
    >
      <input
        type="hidden"
        name="csrf_token"
        value={csrfToken}
      />

      <div className="relative w-full">
        <input
          name="passphrase"
          type={visible ? 'text' : 'password'}
          required
          autoFocus
          autoComplete="current-password"
          placeholder="passphrase…"
          className="h-12 w-full rounded-composer border border-hairline bg-overlay px-4 pr-14 text-body text-ink outline-none transition-colors duration-200 placeholder:text-ink-muted focus:border-accent"
        />
        <button
          type="button"
          aria-label={visible ? 'sembunyikan passphrase' : 'tampilkan passphrase'}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted active:bg-overlay"
        >
          {visible ? <IconEyeOff className="h-5 w-5" /> : <IconEye className="h-5 w-5" />}
        </button>
      </div>

      {hasError === 'throttle' ? (
        <p role="alert" className="text-meta text-danger">
          terlalu banyak percobaan. tunggu sebentar, lalu coba lagi.
        </p>
      ) : hasError === 'csrf' ? (
        <p role="alert" className="text-meta text-danger">
          sesi tidak valid. silakan muat ulang halaman dan coba lagi.
        </p>
      ) : hasError ? (
        <p role="alert" className="text-meta text-danger">
          passphrase tidak cocok. coba lagi ya.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy || !csrfLoaded}
        className="flex h-12 w-full items-center justify-center rounded-full bg-accent text-label font-medium text-accent-ink transition-opacity active:opacity-85 disabled:opacity-70"
      >
        {busy ? 'membuka ruang…' : 'buka ruang'}
      </button>
    </form>
  );
}