-- M0: skema awal Companion
-- Jalankan di Supabase SQL Editor atau `supabase db push`.

create extension if not exists vector;

create table if not exists messages (
  id            uuid primary key default gen_random_uuid(),
  role          text not null check (role in ('user', 'assistant')),
  content       text not null,
  embedding     vector(1024),
  summarized_at timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists messages_created_at_idx on messages (created_at desc);
create index if not exists messages_embedding_idx
  on messages using hnsw (embedding vector_cosine_ops);

create table if not exists facts (
  id         uuid primary key default gen_random_uuid(),
  key        text not null unique,
  value      text not null,
  updated_at timestamptz not null default now()
);

create table if not exists summaries (
  id           uuid primary key default gen_random_uuid(),
  content      text not null,
  covers_until timestamptz not null,
  created_at   timestamptz not null default now()
);

create table if not exists persona_versions (
  id         uuid primary key default gen_random_uuid(),
  content    text not null,
  note       text,
  created_at timestamptz not null default now()
);

create table if not exists memory_jobs (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('summarize', 'facts', 'embed')),
  status     text not null default 'pending'
             check (status in ('pending', 'running', 'done', 'failed')),
  attempts   int not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key          text not null,
  window_start timestamptz not null,
  count        int not null default 0,
  primary key (key, window_start)
);

create table if not exists login_attempts (
  ip           text not null,
  attempted_at timestamptz not null default now()
);

-- RLS aktif tanpa policy: anon ditolak, service key (server) tetap bisa.
alter table messages         enable row level security;
alter table facts            enable row level security;
alter table summaries        enable row level security;
alter table persona_versions enable row level security;
alter table memory_jobs      enable row level security;
alter table rate_limits      enable row level security;
alter table login_attempts   enable row level security;
