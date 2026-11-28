import 'server-only';

import { NIMChatModel } from '../model/nim';

export async function extractFacts(
  model: NIMChatModel,
  messages: { role: string; content: string }[]
): Promise<{ key: string; value: string }[]> {
  const transcript = messages.map((m) => `${m.role}: ${m.content}`).join('\n');
  const prompt = `Ekstrak fakta penting tentang pengguna dari obrolan berikut. Kembalikan JSON array: [{"key": "...", "value": "..."}]. Kunci dalam huruf kecil, spasi diganti underscore, tanpa penjelasan tambahan.\n\n${transcript}`;

  const parts: string[] = [];
  for await (const delta of model.stream(
    [{ role: 'user', content: prompt }],
    { maxTokens: 1024 }
  )) {
    parts.push(delta);
  }

  const text = parts.join('').trim();
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item: Record<string, unknown>) => item.key && item.value)
        .map((item: Record<string, unknown>) => ({
          key: String(item.key).toLowerCase().replace(/\s+/g, '_'),
          value: String(item.value),
        }));
    }
  } catch {
    // Output rusak — abaikan, tidak ada fakta yang diekstrak.
  }

  return [];
}
