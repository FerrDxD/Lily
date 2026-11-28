import { OpenAI } from 'openai';

export type EmbeddingKind = 'query' | 'passage';

export interface Embedder {
  embed(texts: string[], kind: EmbeddingKind): Promise<number[][]>;
}

export class NIMEmbedder implements Embedder {
  private client: OpenAI;

  constructor(opts?: { apiKey?: string; baseURL?: string; model?: string }) {
    this.client = new OpenAI({
      apiKey: opts?.apiKey ?? process.env.NIM_API_KEY,
      baseURL: opts?.baseURL ?? 'https://integrate.api.nvidia.com/v1',
    });
  }

  private model(): string {
    return process.env.NIM_EMBED_MODEL ?? 'nvidia/nv-embedqa-e5-v5';
  }

  async embed(texts: string[], kind: EmbeddingKind): Promise<number[][]> {
    // NIM menerima parameter tambahan input_type yang tidak ada di tipe OpenAI standar.
    const resp = await this.client.embeddings.create({
      model: this.model(),
      input: texts,
      ...(kind ? { input_type: kind } : {}),
    } as unknown as Parameters<OpenAI['embeddings']['create']>[0]);

    return resp.data.map((d) =>
      Array.isArray(d.embedding) ? d.embedding : []
    );
  }
}
