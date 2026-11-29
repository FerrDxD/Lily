'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { IconBack, IconBookmark, IconCheck } from '@/components/icon';
import { TopBar } from '@/components/top-bar';
import { CHARACTER_NAME } from '@/lib/brand';

type Version = {
  id: string;
  content: string;
  note: string | null;
  created_at: string;
};

export default function PersonaPage() {
  const [content, setContent] = useState('');
  const [versions, setVersions] = useState<Version[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const active = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/persona');
      if (!res.ok) throw new Error('gagal memuat persona');
      const data = await res.json();
      if (!active.current) return;
      setContent(data.active ?? '');
      setVersions(data.versions ?? []);
    } catch (err: unknown) {
      if (active.current) {
        setError(err instanceof Error ? err.message : 'gagal memuat persona');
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

  const save = async () => {
    const trimmed = content.trim();
    if (!trimmed || saving) return;

    setSaving(true);
    setSavedAt(null);
    try {
      const res = await fetch('/api/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: trimmed, note: note.trim() || undefined }),
      });
      if (!res.ok) throw new Error('gagal menyimpan versi');
      setNote('');
      setSavedAt(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      );
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'gagal menyimpan versi');
    } finally {
      setSaving(false);
    }
  };

  const restore = (text: string) => {
    setContent(text);
    setSavedAt(null);
    textareaRef.current?.focus();
  };

  return (
    <div className="flex min-h-dvh justify-center bg-canvas text-ink">
      <div className="flex w-full max-w-[480px] flex-col bg-canvas pt-safe pb-safe page-enter">
        <TopBar
          title="persona"
          backHref="/chat"
          right={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-caption text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              aktif
            </span>
          }
        />

        <div className="flex flex-col gap-4 px-4 pt-5">
          {error ? (
            <p role="alert" className="rounded-card border border-danger px-4 py-3 text-meta text-danger">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-between">
            <span className="text-meta tracking-wide text-ink-muted">
              instruksi kepribadian {CHARACTER_NAME}
            </span>
            <span className="text-caption text-ink-muted">{content.length} karakter</span>
          </div>

          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            spellCheck={false}
            maxLength={20000}
            placeholder="tuliskan bagaimana dia seharusnya bersikap dan berbicara saat menemanimu…"
            aria-label="instruksi kepribadian"
            className="min-h-[340px] w-full resize-none rounded-card border border-hairline bg-surface p-4 text-body leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-accent"
          />

          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="catatan perubahan (opsional)"
            aria-label="catatan perubahan"
            className="h-11 w-full rounded-card border border-hairline bg-overlay px-4 text-label text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-accent"
          />

          <button
            type="button"
            onClick={() => void save()}
            disabled={!content.trim() || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-label font-medium text-accent-ink transition-opacity active:opacity-90 disabled:opacity-40"
          >
            <IconBookmark className="h-[18px] w-[18px]" />
            {saving ? 'menyimpan…' : 'simpan versi baru'}
          </button>

          {savedAt ? (
            <div className="flex items-center justify-between rounded-card border border-hairline bg-surface px-3 py-2 text-caption text-ink-muted">
              <span className="flex items-center gap-1.5">
                <IconCheck className="h-4 w-4 text-success" />
                versi tersimpan ke riwayat
              </span>
              <span>{savedAt}</span>
            </div>
          ) : null}
        </div>

        <div className="mx-4 my-6 h-px bg-hairline" />

        <div className="flex flex-col gap-3 px-4">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-meta font-medium text-ink-muted">riwayat versi</h2>
            <span className="text-caption text-ink-muted">
              {loading ? '…' : `${versions.length} versi tersimpan`}
            </span>
          </div>

          {loading ? (
            <p className="text-body text-ink-muted">memuat…</p>
          ) : versions.length === 0 ? (
            <p className="text-body leading-relaxed text-ink-muted">
              belum ada versi tersimpan. versi pertama dibuat saat kamu menyimpan perubahan
              di atas.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {versions.map((v, index) => (
                <article
                  key={v.id}
                  className="flex flex-col gap-2 rounded-card border border-hairline bg-surface p-4"
                >
                  <div className="flex h-9 items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-meta text-ink-muted">
                        {new Date(v.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      {index === 0 ? (
                        <span className="rounded bg-overlay px-1.5 py-0.5 text-caption font-medium text-accent">
                          terpasang
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => restore(v.content)}
                      className="-mr-2 flex min-h-11 items-center rounded-full px-3 text-label font-medium text-accent"
                    >
                      pulihkan
                    </button>
                  </div>
                  {v.note ? (
                    <p className="text-label leading-snug text-ink">{v.note}</p>
                  ) : null}
                  <p className="line-clamp-2 text-meta leading-normal text-ink-muted">
                    {v.content}
                  </p>
                </article>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-start gap-2.5 rounded-card border border-hairline bg-surface p-3.5">
            <IconBack className="mt-0.5 h-[18px] w-[18px] shrink-0 text-ink-muted" />
            <p className="text-caption leading-relaxed text-ink-muted">
              instruksi ini dipakai setiap kali sesi baru dimulai. setiap simpan membuat
              versi baru yang bisa kamu pulihkan; versi lama tidak pernah tertimpa.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}