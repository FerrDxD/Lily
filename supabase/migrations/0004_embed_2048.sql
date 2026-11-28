-- M2-revisi 2: pakai nvidia/nemotron-3.5-embed-1b (2048 dimensi).
--
-- Migrasi 0003 yang memakai halfvec(4096) dibatalkan: index hnsw menolak
-- kolom di atas 4.000 dimensi, dan 4096 memang melewatinya.
--
-- 2048 dimensi juga di atas batas index untuk tipe `vector` (2.000), jadi
-- index hnsw tidak dibuat. Untuk satu pengguna, pencarian eksak (exact
-- nearest neighbour) sudah cukup: recall sempurna dan hitungannya masih
-- ringan pada skala ribuan pesan. Kalau nanti jumlah pesan sangat besar
-- dan retrieval terasa lambat, baru pertimbangkan index.
--
-- Aman dijalankan baik dari skema semula (vector(1024)) maupun dari skema
-- setengah jalan hasil 0003 (halfvec(4096)).

drop index if exists messages_embedding_idx;

alter table messages
  alter column embedding type vector(2048)
  using (embedding::vector(2048));

create or replace function match_messages(
  query_embedding vector(2048),
  match_count int default 8,
  min_score float8 default 0.35
)
returns table (
  id uuid,
  role text,
  content text,
  similarity float8,
  created_at timestamptz
)
language sql stable as $$
  select
    m.id,
    m.role,
    m.content,
    1 - (m.embedding <=> query_embedding) as similarity,
    m.created_at
  from messages m
  where m.embedding is not null
    and 1 - (m.embedding <=> query_embedding) > min_score
  order by m.embedding <=> query_embedding
  limit match_count;
$$;