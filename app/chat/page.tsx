export default function ChatPage() {
  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex h-14 items-center justify-between border-b border-border px-4">
        <span className="font-medium">Companion</span>
        <form action="/api/logout" method="post">
          <button type="submit" className="text-sm text-muted">
            keluar
          </button>
        </form>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-muted">
        Fondasi siap. Obrolan menyusul di M1.
      </div>
    </main>
  );
}
