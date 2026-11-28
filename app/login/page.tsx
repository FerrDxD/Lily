// searchParams dipakai untuk pesan error; biarkan route ini dirender saat request.
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  const { e } = await searchParams;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-medium">Companion</h1>
        <p className="mt-2 text-sm text-muted">Masukkan passphrase untuk masuk.</p>

        <form action="/api/login" method="post" className="mt-6 flex flex-col gap-3">
          <input
            name="passphrase"
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            placeholder="passphrase"
            className="h-12 rounded-2xl border border-border bg-surface-2 px-4 text-base outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="h-12 rounded-2xl bg-accent font-medium text-bg"
          >
            masuk
          </button>
        </form>

        {e ? <p className="mt-3 text-sm text-danger">Passphrase salah.</p> : null}
      </div>
    </main>
  );
}
