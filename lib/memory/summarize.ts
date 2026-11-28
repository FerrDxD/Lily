import 'server-only';

import { NIMChatModel } from '../model/nim';

export async function summarizeMessages(
  model: NIMChatModel,
  messages: { role: string; content: string }[]
): Promise<string> {
  const transcript = messages.map((m) => `${m.role}: ${m.content}`).join('\n');
  const prompt = `Ringkas obrolan berikut dalam 3–5 kalimat. Sertakan fakta penting, emosi, keputusan, dan janji.\n\n${transcript}`;

  const parts: string[] = [];
  for await (const delta of model.stream(
    [{ role: 'user', content: prompt }],
    { maxTokens: 1024 }
  )) {
    parts.push(delta);
  }

  return parts.join('').trim();
}
