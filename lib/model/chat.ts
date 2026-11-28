export type Msg = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type ChatErrorCode = 'RATE_LIMIT' | 'MODEL' | 'TIMEOUT';

export class ChatError extends Error {
  constructor(
    public code: ChatErrorCode,
    message: string,
    public retryable: boolean
  ) {
    super(message);
    this.name = 'ChatError';
  }
}

export interface ChatModel {
  stream(
    messages: Msg[],
    opts?: { temperature?: number; maxTokens?: number }
  ): AsyncIterable<string>;
}
