import 'server-only';

import { supabaseAdmin } from '../db/client';
import { Embedder } from '../model/embed';

export type RetrievedMessage = {
  id: string;
  role: string;
  content: string;
  similarity: number;
  created_at: string;
};

export async function retrieve(
  embedder: Embedder,
  query: string,
  opts?: { matchCount?: number; minScore?: number }
): Promise<RetrievedMessage[]> {
  const [embedding] = await embedder.embed([query], 'query');

  const { data, error } = await supabaseAdmin()
    .rpc('match_messages', {
      query_embedding: embedding,
      match_count: opts?.matchCount ?? 8,
      min_score: opts?.minScore ?? 0.35,
    });

  if (error) {
    throw new Error(`Retrieval gagal: ${error.message}`);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    role: String(row.role),
    content: String(row.content),
    similarity: Number(row.similarity),
    created_at: String(row.created_at),
  }));
}
