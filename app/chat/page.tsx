'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { IconMenu, IconSend } from '@/components/icon';
import { CHARACTER_NAME, COMPOSER_PLACEHOLDER } from '@/lib/brand';

const API_CHAT = '/api/chat';
const API_HISTORY = '/api/history';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
};

type StreamError = { message: string; retryable: boolean };

const MENU_ITEMS = [
  { href: '/memory', label: 'memori' },
  { href: '/persona', label: 'persona' },
];

// Render teks dengan penanda italic *kata* atau _kata_ ke <em>.
// Cocok dengan pola teks yang umum dipakai dalam respons LLM.
function parseItalic(text: string): React.ReactNode[] {
  const parts = text.split(/(\*[^*]+?\*|_[^_]+?_)/g);
  return parts.map((part, i) => {
    const isItalic =
      part.length > 2 &&
      ((part.startsWith('*') && part.endsWith('*')) ||
        (part.startsWith('_') && part.endsWith('_')));
    return isItalic ? <em key={i}>{part.slice(1, -1)}</em> : part;
  });
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [writing, setWriting] = useState(false);
  const [streamError, setStreamError] = useState<StreamError | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const atBottomRef = useRef(true);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (atBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;

    (async () => {
      const res = await fetch(`${API_HISTORY}?limit=50`);
      if (!res.ok || !active) return;
      const data = await res.json();
      if (active) {
        // Urutkan lama di atas, baru di bawah (mirip aplikasi chat umum).
        setMessages(
          [...(data.messages ?? [])].sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          )
        );
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const streamResponse = useCallback(
    async (text: string): Promise<StreamError | null> => {
      let assistantContent = '';
      let assistantId: string | null = null;

      try {
        const res = await fetch(API_CHAT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text }),
        });

        if (!res.ok || !res.body) {
          return { message: 'gagal menghubungi server', retryable: true };
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const payload = line.slice(6);
            if (!payload) continue;

            try {
              const event = JSON.parse(payload);

              if (event.type === 'delta' && typeof event.text === 'string') {
                assistantContent += event.text;
                setMessages((prev) => {
                  const last = prev[prev.length - 1];
                  if (last && last.role === 'assistant' && last.id.startsWith('tmp-')) {
                    return [
                      ...prev.slice(0, -1),
                      { ...last, content: last.content + event.text },
                    ];
                  }
                  if (!assistantId) {
                    assistantId = `tmp-${Date.now()}`;
                    return [
                      ...prev,
                      {
                        id: assistantId,
                        role: 'assistant',
                        content: event.text,
                        created_at: new Date().toISOString(),
                      },
                    ];
                  }
                  return prev;
                });
              } else if (event.type === 'done') {
                assistantId = event.messageId ?? assistantId;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, id: event.messageId, content: assistantContent || m.content }
                      : m
                  )
                );
              } else if (event.type === 'error') {
                return {
                  message: event.message ?? 'terjadi kesalahan',
                  retryable: Boolean(event.retryable),
                };
              }
            } catch {
              // abaikan event yang tidak bisa di-parse
            }
          }
        }

        return null;
      } catch {
        return { message: 'gagal menghubungi server', retryable: true };
      }
    },
    []
  );

  const appendUserAndStream = useCallback(
    async (text: string) => {
      const optimisticId = `opt-${Date.now()}`;
      const userMsg: ChatMessage = {
        id: optimisticId,
        role: 'user',
        content: text,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setStreamError(null);
      setWriting(true);
      atBottomRef.current = true;
      textareaRef.current?.focus();

      const err = await streamResponse(text);

      setWriting(false);
      if (err) setStreamError(err);
    },
    [streamResponse]
  );

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || writing) return;
    setInput('');
    void appendUserAndStream(text);
  };

  const handleRetry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser || writing) return;
    setStreamError(null);
    void appendUserAndStream(lastUser.content);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const text = e.currentTarget.value.trim();
      if (!text || writing) return;
      setInput('');
      void appendUserAndStream(text);
    }
  };

  const handleScroll = () => {
    const el = messagesEndRef.current?.parentElement;
    if (!el) return;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
  };

  return (
    <div className="flex min-h-dvh justify-center bg-canvas text-ink">
      <div className="relative flex w-full max-w-[480px] flex-col bg-canvas pt-safe pb-safe page-enter">
        <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-3 border-b border-hairline bg-canvas px-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bubble-user font-display text-label font-semibold text-accent">
              {CHARACTER_NAME.charAt(0).toUpperCase()}
            </span>
            <h1 className="font-display text-name leading-tight text-ink">
              {CHARACTER_NAME}
            </h1>
          </div>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="menu opsi"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors active:bg-overlay"
            >
              <IconMenu className="h-5 w-5" />
            </button>
            {menuOpen ? (
              <div className="absolute right-0 top-12 z-40 w-48 rounded-2xl border border-hairline bg-surface p-1">
                {MENU_ITEMS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex h-11 items-center rounded-xl px-3 text-body text-ink transition-colors active:bg-overlay"
                  >
                    {item.label}
                  </a>
                ))}
                <a
                  href="/api/export"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 items-center rounded-xl px-3 text-body text-ink transition-colors active:bg-overlay"
                >
                  ekspor json
                </a>
                <div className="mx-2 my-1 h-px bg-hairline" />
                <form action="/api/logout" method="post">
                  <button
                    type="submit"
                    className="flex h-11 w-full items-center rounded-xl px-3 text-body text-danger transition-colors active:bg-overlay"
                  >
                    keluar
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </header>

        <div
          className="no-scrollbar flex-1 overflow-y-auto px-4 pt-5"
          onScroll={handleScroll}
        >
          {messages.length === 0 ? (
            <p className="pt-16 text-center text-body leading-relaxed text-ink-muted">
              belum ada obrolan. sapa {CHARACTER_NAME} dulu, malam ini lagi sepi.
            </p>
          ) : null}

          <div className="flex flex-col gap-5 pb-6">
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex w-full justify-end">
                  <div className="max-w-[78%] rounded-bubble rounded-br-[6px] bg-bubble-user px-4 py-3 text-body leading-relaxed break-words text-ink">
                    {parseItalic(m.content)}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex w-full justify-start">
                  <div
                    aria-live="polite"
                    className="max-w-[78%] rounded-bubble rounded-bl-[6px] bg-surface px-4 py-3 text-body leading-relaxed break-words text-ink"
                  >
                    {parseItalic(m.content)}
                  </div>
                </div>
              )
            )}

            {writing ? (
              <div className="flex w-full justify-start pt-1">
                <div className="flex h-10 items-center gap-1.5 rounded-bubble rounded-bl-[6px] bg-surface px-4 py-3">
                  <TypingDot delay="0ms" />
                  <TypingDot delay="250ms" />
                  <TypingDot delay="500ms" />
                </div>
              </div>
            ) : null}
          </div>

          <div ref={messagesEndRef} />
        </div>

        {streamError ? (
          <div
            role="alert"
            className="z-40 border-t border-hairline bg-surface px-4 py-2.5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 flex-1 text-meta text-danger">{streamError.message}</p>
              {streamError.retryable ? (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex h-11 shrink-0 items-center rounded-full px-3 text-label font-medium text-accent"
                >
                  coba lagi
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="sticky bottom-0 z-40 w-full border-t border-hairline bg-canvas p-3 pb-safe">
          <form
            onSubmit={sendMessage}
            className="flex w-full items-center gap-2 rounded-full border border-hairline bg-overlay py-1 pl-4 pr-1"
          >
            <textarea
              ref={textareaRef}
              value={input}
              rows={1}
              maxLength={4000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={COMPOSER_PLACEHOLDER}
              aria-label="tulis pesan"
              className="no-scrollbar max-h-[120px] min-h-11 flex-1 resize-none bg-transparent py-2 text-body leading-relaxed text-ink outline-none placeholder:text-ink-muted"
            />
            <button
              type="submit"
              disabled={!input.trim() || writing}
              aria-label="kirim pesan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink transition-opacity active:opacity-90 disabled:bg-hairline disabled:text-ink-muted"
            >
              <IconSend className="h-5 w-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function TypingDot({ delay }: { delay: string }) {
  return (
    <span
      className="h-1.5 w-1.5 rounded-full bg-ink-muted"
      style={{
        animation: 'typing-pulse 1.2s ease-in-out infinite',
        animationDelay: delay,
      }}
    />
  );
}