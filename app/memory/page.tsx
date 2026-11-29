'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { IconAlert, IconChevron, IconDelete } from '@/components/icon';
import { TopBar } from '@/components/top-bar';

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

type LastBackup = { path: string; date: string } | null;

const KIND_LABEL: Record<string, string> = {
  summarize: 'ringkasan',
  facts: 'fakta',
  embed: 'embedding',
};

export default function MemoryPage() {
  const [facts, setFacts] = useState<Fact[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [lastBackup, setLastBackup] = useState<LastBackup>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const active = useRef(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/memory');
      if (!res.ok) throw new Error('gagal memuat memori');
      const data = await res.json();
      if (!active.current) return;
      setFacts(data.facts ?? []);
      setSummaries(data.summaries ?? []);
      setJobs(data.jobs ?? []);
      setLastBackup(data.lastBackup ?? null);
    } catch (err: unknown) {
      if (active.current) {
        setError(err instanceof Error ? err.message : 'gagal memuat memori');
      }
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
    if (!confirm('hapus fakta ini?')) return;
    try {
      const res = await fetch(`/api/memory/facts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('gagal menghapus fakta');
      setFacts((prev) => prev.filter((f) => f.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'gagal menghapus fakta');
    }
  };

  const failedJobs = jobs.filter((j) => j.status === 'failed');

  return (
    <div className="flex min-h-dvh justify-center bg-canvas text-ink">
      <div className="flex w-full max-w-[480px] flex-col bg-canvas pt-safe pb-safe page-enter">
        <TopBar
          title="memori"
          backHref="/chat"
          right={
            <>
              <span className="hidden text-right text-caption leading-tight text-ink-muted sm:block">
                backup terakhir
                <span className="block opacity-80">
                  {lastBackup ? formatFullDate(`${lastBackup.date}T03:00:00`) : 'belum ada'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => void load()}
                className="flex h-11 items-center rounded-full px-3 text-label font-medium text-ink-muted"
              >
                segarkan
              </button>
            </>
          }
        />

        <div className="flex flex-col gap-5 px-4 py-5">
          {failedJobs.length > 0 ? (
            <section
              role="alert"
              className="flex items-center justify-between gap-3 rounded-card border border-danger bg-surface p-3.5 px-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <IconAlert className="h-4 w-4 shrink-0 text-danger" />
                <p className="truncate text-body text-ink">
                  {failedJobs.length} job memori gagal disinkronkan
                </p>
              </div>
              <button
                type="button"
                onClick={() => void load()}
                className="flex h-11 shrink-0 items-center rounded-full px-3 text-label font-medium text-danger"
              >
                coba lagi
              </button>
            </section>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-card border border-danger px-4 py-3 text-meta text-danger">
              {error}
            </p>
          ) : null}

          <section className="flex flex-col">
            <div className="flex items-center justify-between px-1 pb-2">
              <h2 className="text-meta tracking-wider text-ink-muted">fakta tersimpan</h2>
              <span className="text-caption text-ink-muted">
                {loading ? '…' : `${facts.length} catatan`}
              </span>
            </div>
            <div className="divide-y divide-hairline overflow-hidden rounded-card border border-hairline bg-surface">
              {loading ? (
                <p className="p-4 text-body text-ink-muted">memuat…</p>
              ) : facts.length === 0 ? (
                <p className="p-4 text-body leading-relaxed text-ink-muted">
                  belum ada fakta. ceritakan sesuatu tentang dirimu, nanti muncul di sini
                  otomatis dan bisa kamu hapus kapan saja.
                </p>
              ) : (
                facts.map((f) => (
                  <article key={f.id} className="flex items-center justify-between p-4">
                    <div className="min-w-0 pr-3">
                      <span className="block font-mono text-caption tracking-wide text-ink-muted">
                        {f.key}
                      </span>
                      <span className="mt-0.5 block text-body leading-relaxed break-words text-ink">
                        {f.value}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label={`hapus catatan ${f.key}`}
                      onClick={() => deleteFact(f.id)}
                      className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors active:bg-overlay active:text-danger"
                    >
                      <IconDelete className="h-5 w-5" />
                    </button>
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="flex flex-col">
            <div className="flex items-center justify-between px-1 pb-2">
              <h2 className="text-meta tracking-wider text-ink-muted">ringkasan berkala</h2>
              <span className="text-caption text-ink-muted">
                {loading ? '…' : `${summaries.length} periode`}
              </span>
            </div>
            <div className="divide-y divide-hairline overflow-hidden rounded-card border border-hairline bg-surface">
              {loading ? (
                <p className="p-4 text-body text-ink-muted">memuat…</p>
              ) : summaries.length === 0 ? (
                <p className="p-4 text-body leading-relaxed text-ink-muted">
                  ringkasan dibuat otomatis setelah sekitar 30 pesan. belum ada yang perlu
                  diringkas.
                </p>
              ) : (
                summaries.map((s) => {
                  const open = expanded === s.id;
                  return (
                    <div key={s.id} className="flex flex-col">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setExpanded(open ? null : s.id)}
                        className="flex min-h-[52px] w-full items-center justify-between gap-3 p-4 text-left active:bg-overlay"
                      >
                        <span className="min-w-0 flex-1 text-body leading-relaxed text-ink">
                          {formatPeriod(s.covers_until)}
                        </span>
                        <IconChevron
                          className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {open ? (
                        <div className="px-4 pb-4">
                          <div className="rounded-card border border-hairline bg-overlay p-3.5">
                            <p className="font-display text-label leading-relaxed text-ink">
                              {s.content}
                            </p>
                            <p className="mt-3 border-t border-hairline pt-2.5 text-caption text-ink-muted">
                              dibuat {formatFullDate(s.created_at)}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="flex flex-col">
            <h2 className="px-1 pb-2 text-meta tracking-wider text-ink-muted">
              status job memori
            </h2>
            <div className="divide-y divide-hairline overflow-hidden rounded-card border border-hairline bg-surface">
              {jobs.length === 0 ? (
                <p className="p-4 text-body text-ink-muted">belum ada job memori.</p>
              ) : (
                jobs.slice(0, 8).map((j) => (
                  <div key={j.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="text-body text-ink">{KIND_LABEL[j.kind] ?? j.kind}</p>
                      <p className="text-caption text-ink-muted">
                        percobaan {j.attempts}
                        {j.last_error ? ` · ${j.last_error}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-caption ${
                        j.status === 'done'
                          ? 'bg-success/15 text-success'
                          : j.status === 'failed'
                            ? 'bg-danger/15 text-danger'
                            : 'bg-overlay text-ink-muted'
                      }`}
                    >
                      {j.status === 'done'
                        ? 'selesai'
                        : j.status === 'failed'
                          ? 'gagal'
                          : j.status === 'running'
                            ? 'berjalan'
                            : 'menunggu'}
                    </span>
                  </div>
                ))
              )}
            </div>
            <p className="px-1 pt-2 text-caption leading-relaxed text-ink-muted">
              job yang gagal dicoba ulang otomatis sampai tiga kali; statusnya terlihat di
              sini, tidak pernah senyap.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function formatPeriod(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' });
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}