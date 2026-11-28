'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Fact = { id: string; key: string; value: string; updated_at: string };
type Summary = { id: string; content: string; covers_until: string; created_at: string };
type Job = {
  id: string;
  kind: string;
  status: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
};

export default function MemoryPage() {
  const [facts, setFacts] = useState<Fact[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const active = useRef(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/memory');
      if (!res.ok || !active.current) throw new Error('Gagal memuat memori');
      const data = await res.json();
      if (active.current) {
        setFacts(data.facts ?? []);
        setSummaries(data.summaries ?? []);
        setJobs(data.jobs ?? []);
      }
    } catch (err: unknown) {
      if (active.current)
        setError(err instanceof Error ? err.message : 'Gagal memuat memori');
    } finally {
      if (active.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    active.current = true;

    (async () => {
      await load();
    })();

    return () => {
      active.current = false;
    };
  }, [load]);

  const deleteFact = async (id: string) => {
    if (!confirm('Hapus fakta ini?')) return;
    try {
      const res = await fetch(`/api/memory/facts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Gagal menghapus fakta');
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus fakta');
    }
  };

  return (
    <main className="flex min-h-dvh flex-col border-t border-border">
      <header className="flex h-14 items-center justify-between border-b border-border px-4 bg-surface">
        <span className="font-medium">Memori</span>
        <button
          onClick={() => void load()}
          className="text-sm text-muted hover:text-text transition-colors"
        >
          segarkan
        </button>
      </header>

      <div className="flex flex-1 overflow-y-auto px-4 py-6">
        {loading && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted">
            <p>memuat memori…</p>
          </div>
        )}

        {!loading && (
          <>
            <section className="mb-8">
              <h2 className="text-sm font-medium text-muted mb-3">Fakta</h2>
              {facts.length === 0 ? (
                <p className="text-sm text-muted">Belum ada fakta yang tersimpan.</p>
              ) : (
                <ul className="space-y-2">
                  {facts.map((f) => (
                    <li key={f.id} className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface">
                      <div>
                        <p className="text-sm font-medium">{f.key}</p>
                        <p className="text-sm text-text break-words">{f.value}</p>
                        <p className="text-xs text-muted">
                          diperbarui {new Date(f.updated_at).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteFact(f.id)}
                        className="text-xs text-danger underline underline-offset-2 hover:text-danger/80"
                      >
                        hapus
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mb-8">
              <h2 className="text-sm font-medium text-muted mb-3">Ringkasan</h2>
              {summaries.length === 0 ? (
                <p className="text-sm text-muted">Belum ada ringkasan.</p>
              ) : (
                <ul className="space-y-3">
                  {summaries.map((s) => (
                    <li key={s.id} className="p-3 rounded-xl border border-border bg-surface text-sm leading-relaxed">
                      {s.content}
                      <p className="text-xs text-muted mt-1">
                        mencakup hingga{' '}
                        {new Date(s.covers_until).toLocaleDateString('id-ID')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="text-sm font-medium text-muted mb-3">
                Status Job Memori
              </h2>
              {jobs.length === 0 ? (
                <p className="text-sm text-muted">Belum ada job memori.</p>
              ) : (
                <ul className="space-y-2">
                  {jobs.map((j) => (
                    <li key={j.id} className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface">
                      <div>
                        <p className="text-sm font-medium">{j.kind}</p>
                        <p className="text-xs text-muted">
                          status: {j.status} · percobaan: {j.attempts}
                          {j.last_error ? ` · ${j.last_error}` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded-full ${
                          j.status === 'done'
                            ? 'bg-success/20 text-success'
                            : j.status === 'failed'
                              ? 'bg-danger/20 text-danger'
                              : 'bg-muted/20 text-muted'
                        }`}
                      >
                        {j.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted mt-2">
                Job gagal dengan kurang dari 3 percobaan akan dicoba ulang saat
                halaman ini dimuat.
              </p>
            </section>
          </>
        )}

        {error && (
          <div className="px-4 py-2 text-sm text-danger bg-danger/10 border-b border-border">
            {error}
          </div>
        )}
      </div>
    </main>
  );
}
