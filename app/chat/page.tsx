'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const API_CHAT = '/api/chat';
const API_HISTORY = '/api/history';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
};

type StreamError = { message: string; retryable: boolean };

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [writing, setWriting] = useState(false);
  const [streamError, setStreamError] = useState<StreamError | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const atBottomRef = useRef(true);

  useEffect(() => {
    if (atBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages]);

  useEffect(() => {
    let active = true;

    (async () => {
      const res = await fetch(`${API_HISTORY}?limit=50`);
      if (!res.ok || !active) return;
      const data = await res.json();
      if (active) setMessages((data.messages ?? []).reverse());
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
          return { message: 'Gagal menghubungi server', retryable: true };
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
                  message: event.message ?? 'Terjadi kesalahan',
                  retryable: !!event.retryable,
                };
              }
            } catch {
              // abaikan event yang tidak bisa di-parse
            }
          }
        }

        return null;
      } catch {
        return { message: 'Gagal menghubungi server', retryable: true };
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
      sendMessage(e as unknown as React.FormEvent);
    }
  };

  const handleScroll = () => {
    const el = messagesEndRef.current?.parentElement;
    if (!el) return;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
  };

  return (
    <main className="flex min-h-dvh flex-col border-t border-border">
      <header className="flex h-14 items-center justify-between border-b border-border px-4 bg-surface">
        <span className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-accent-soft flex items-center justify-center text-xs font-medium">L</span>
          <span className="font-medium">Lily</span>
        </span>
        <button className="text-sm text-muted hover:text-text transition-colors">⋯</button>
      </header>

      <div className="flex flex-1 overflow-y-auto px-4 py-6" onScroll={handleScroll}>
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted">
            <p>Lily belum ada percakapan. Mulai dengan mengirim pesan pertama.</p>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex w-full max-w-[78%] mb-4 self-${m.role === 'user' ? 'end' : 'start'}${
              m.role === 'user' ? ' justify-end' : ' justify-start'
            }`}
          >
            <div
              className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-accent-soft rounded-tr-6 text-text'
                  : 'bg-surface rounded-tl-6 border border-border text-text'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {writing && (
          <div className="flex justify-start mb-4 self-start">
            <div className="bg-surface rounded-2xl border border-border px-4 py-3 text-sm">
              <span className="flex gap-1">
                <span className="w-1 h-1 rounded-full bg-muted animate-pulse"></span>
                <span className="w-1 h-1 rounded-full bg-muted animate-pulse" style={{ animationDelay: '0.2s' }}></span>
                <span className="w-1 h-1 rounded-full bg-muted animate-pulse" style={{ animationDelay: '0.4s' }}></span>
              </span>
              <span className="ml-2 text-muted">menulis...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {streamError && (
        <div className="border-b border-border border-danger px-4">
          <div className="flex items-center gap-2 px-2 py-2 text-sm text-danger bg-danger/10">
            <span>⚠</span>
            <span>{streamError.message}</span>
            {streamError.retryable && (
              <button
                onClick={handleRetry}
                className="ml-2 text-xs font-medium text-accent underline underline-offset-2 hover:text-accent-soft"
              >
                coba lagi
              </button>
            )}
          </div>
        </div>
      )}

      <form onSubmit={sendMessage} className="border-t border-border px-4 pb-4 surface-2 sticky bottom-0" style={{ bottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="tulis pesan…"
            rows={1}
            maxLength={4000}
            className="flex-1 resize-none min-h-[44px] max-h-[120px] overflow-y-auto border border-border rounded-2xl bg-bg px-4 py-2.5 text-base text-text outline-none focus:border-accent placeholder-muted"
          />
          <button
            type="submit"
            disabled={!input.trim() || writing}
            className="h-12 w-12 rounded-full bg-accent text-bg disabled:bg-surface disabled:text-muted flex items-center justify-center"
          >
            ➤
          </button>
        </div>
      </form>
    </main>
  );
}
