-- M2-revisi: embedding model menghasilkan 4096 dimensi.
-- pgvector: tipe `vector` hanya bisa diindeks sampai 2.000 dimensi, jadi
-- kolom dipindah ke `halfvec(4096)` (mendukung sampai 4.000 dimensi).
-- Jalankan SETELAH 0002_memory_rpc.sql. Aman kalau kolom masih berisi NULL;
-- kalau sudah ada embedding 1024, kosongkan dulu atau hapus barisnya.

-- Hapus index lama yang memakai vector_cosine_ops.
drop index if exists messages_embedding_idx;

-- Ubah tipe kolom. Kolom 'using' melempar cast dari vector ke halfvec.
alter table messages
  alter column embedding type halfvec(4096)
  using (embedding::halfvec(4096));

-- Index ekspresi dengan operator halfvec.
create index if not exists messages_embedding_idx
  on messages using hnsw ((embedding::halfvec(4096)) halfvec_cosine_ops);

-- Fungsi retrieval diperbarui untuk halfvec supaya <=> tetap memakai operator.
create or replace function match_messages(
  query_embedding halfvec(4096),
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
    1 - (m.embedding::halfvec(4096) <=> query_embedding) as similarity,
    m.created_at
  from messages m
  where m.embedding is not null
    and 1 - (m.embedding::halfvec(4096) <=> query_embedding) > min_score
  order by m.embedding::halfvec(4096) <=> query_embedding
  limit match_count;
$$;