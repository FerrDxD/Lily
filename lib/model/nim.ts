import { OpenAI } from 'openai';
import type { ChatErrorCode, ChatModel, Msg } from './chat';
import { ChatError } from './chat';

type NIMErrorLike = {
  status?: number;
  code?: string;
  message?: string;
};

const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 1000;

function isRateLimit(err: unknown): boolean {
  const e = err as NIMErrorLike;
  return e.status === 429 || e.code === 'rate_limit_exceeded';
}

function isTimeout(err: unknown): boolean {
  if (err instanceof Error) {
    return err.name === 'AbortError' || /timeout/i.test(err.message);
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jitter(ms: number): number {
  return ms + Math.floor(Math.random() * ms);
}

export { ChatError };
export type { ChatModel, Msg };

export class NIMChatModel implements ChatModel {
  private client: OpenAI;

  constructor(opts?: { apiKey?: string; baseURL?: string; model?: string }) {
    this.client = new OpenAI({
      apiKey: opts?.apiKey ?? process.env.NIM_API_KEY,
      baseURL: opts?.baseURL ?? 'https://integrate.api.nvidia.com/v1',
    });
  }

  private model(): string {
    return process.env.NIM_CHAT_MODEL ?? 'meta/llama-3.3-70b-instruct';
  }

  async *stream(
    messages: Msg[],
    opts?: { temperature?: number; maxTokens?: number }
  ): AsyncIterable<string> {
    const model = this.model();
    let attempt = 0;

    while (true) {
      attempt += 1;
      try {
        const stream = await this.client.chat.completions.create({
          model,
          messages: messages.map((m) => ({
            role: m.role as 'system' | 'user' | 'assistant',
            content: m.content,
          })),
          stream: true,
          temperature: opts?.temperature,
          max_tokens: opts?.maxTokens,
        });

        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta as
            | { content?: string | null; reasoning_content?: string | null }
            | undefined;
          // Model reasoning di NIM mengirim isi di reasoning_content, bukan content.
          const text = delta?.content ?? delta?.reasoning_content ?? '';
          if (text) yield text;
        }
        return;
      } catch (err: unknown) {
        const code: ChatErrorCode = isRateLimit(err)
          ? 'RATE_LIMIT'
          : isTimeout(err)
            ? 'TIMEOUT'
            : 'MODEL';
        const retryable = code === 'RATE_LIMIT' || code === 'TIMEOUT';

        if (!retryable || attempt >= MAX_RETRIES) {
          throw new ChatError(
            code,
            err instanceof Error ? err.message : 'Model gagal merespons',
            retryable
          );
        }

        const wait = jitter(BASE_BACKOFF_MS * 2 ** (attempt - 1));
        await sleep(wait);
      }
    }
  }
}
