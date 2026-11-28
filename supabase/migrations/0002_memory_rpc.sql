-- M2: fungsi retrieval vektor + dukungan memori
-- Jalankan di Supabase SQL Editor setelah 0001_init.sql.

create or replace function match_messages(
  query_embedding vector(1024),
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
