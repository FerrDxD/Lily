import 'server-only';

export type Fact = { key: string; value: string };
export type Summary = { content: string };
export type Retrieved = { content: string };
export type RecentMessage = { role: 'user' | 'assistant'; content: string };

export interface ContextOptions {
  persona: string;
  facts: Fact[];
  summaries: Summary[];
  retrieval: Retrieved[];
  recent: RecentMessage[];
  userMessage: string;
  maxTokens?: number;
}

export interface AssembledContext {
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function assembleContext(opts: ContextOptions): AssembledContext {
  const maxTokens = opts.maxTokens ?? 4000;

  // Bagian-bagian dalam urutan pemasukan ke konteks.
  // removable = boleh dibuang saat melebihi batas token, urutan dari yang paling lama.
  const parts: { kind: string; text: string; removable: boolean }[] = [];

  parts.push({ kind: 'persona', text: opts.persona, removable: false }); // 1

  const factsText = opts.facts.map((f) => `- ${f.key}: ${f.value}`).join('\n');
  if (factsText.trim()) {
    parts.push({ kind: 'facts', text: factsText, removable: true }); // 2
  }

  const summariesText = opts.summaries.map((s) => s.content).join('\n');
  if (summariesText.trim()) {
    parts.push({ kind: 'summaries', text: summariesText, removable: true }); // 3
  }

  const retrievalText = opts.retrieval.map((r) => r.content).join('\n');
  if (retrievalText.trim()) {
    parts.push({ kind: 'retrieval', text: retrievalText, removable: true }); // 4
  }

  // 20 pesan terakhir verbatim + pesan baru user — tidak dibuang.
  const recentText = opts.recent
    .map((m) => `${m.role === 'user' ? 'kamu' : 'Lily'}: ${m.content}`)
    .join('\n');
  const userText = `kamu: ${opts.userMessage}`;

  // Gabung semua bagian removable, lalu potong dari belakang (paling lama dulu)
  // bila total melebihi batas.
  let system = parts.map((p) => p.text).join('\n\n');

  let total =
    estimateTokens(system) +
    estimateTokens(recentText) +
    estimateTokens(userText);

  // Potong bagian removable dari yang terakhir (paling lama) ke depan.
  for (let i = parts.length - 1; i >= 0 && total > maxTokens; i--) {
    const part = parts[i];
    if (!part.removable) continue;
    total -= estimateTokens(part.text);
    parts.splice(i, 1);
    system = parts.map((p) => p.text).join('\n\n');
  }

  const messages: { role: 'user' | 'assistant'; content: string }[] = [
    ...opts.recent,
    { role: 'user', content: userText },
  ];

  return { system, messages };
}
