# ARCHITECT — Companion

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-28 |
| Status | Disetujui |
| Dokumen terkait | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [GOVERNANCE.md](./GOVERNANCE.md) · [MILESTONES.md](./MILESTONES.md) |

## 1. Prinsip arsitektur

1. **Satu pengguna, satu thread.** Tidak ada abstraksi multi-tenant yang tidak dipakai.
2. **Server yang memegang rahasia.** API key dan service key tidak pernah menyentuh browser.
3. **Pesan tersimpan sebelum model dipanggil.** Kegagalan model tidak boleh menghilangkan input.
4. **Memori adalah pipeline, bukan prompt panjang.** Retrieval, ringkasan, dan fakta punya jalur sendiri.
5. **Provider bisa ditukar.** Satu interface; NIM implementasi pertama, bukan satu-satunya.

## 2. Stack

| Lapis | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript strict | Familiar; route handler mendukung streaming |
| Styling | Tailwind CSS | Cepat, konsisten dengan token di DESIGN.md |
| Database | Supabase Postgres + pgvector | Sudah dikenal; vektor dan data relasional di satu tempat |
| Model | NVIDIA NIM (`https://integrate.api.nvidia.com/v1`, OpenAI-compatible) | Satu key untuk chat + embedding; menghindari 429 Gemini |
| Hosting | Vercel (Hobby) | Deploy dari git; cron harian |
| Auth | Passphrase + cookie bertanda tangan | Cukup untuk satu pengguna |
| PWA | manifest + ikon | Terasa seperti app di home screen |

## 3. Diagram

```
HP (PWA) ──HTTPS──> Vercel
                     │
                     ├─ proxy ─────── cek cookie ──> /login bila invalid
                     │
                     ├─ /chat ──────── UI chat (streaming)
                     ├─ /memory ────── fakta, ringkasan, status job
                     ├─ /persona ───── editor persona + riwayat versi
                     │
                     ├─ POST /api/chat
                     │    1. simpan pesan user
                     │    2. embed pesan user
                     │    3. retrieve potongan lama
                     │    4. bangun konteks
                     │    5. stream balasan NIM
                     │    6. simpan balasan + enqueue job memori
                     │
                     ├─ /api/export ── JSON lengkap
                     ├─ /api/cron/backup ── snapshot harian ke repo privat
                     │
                     ├─ Supabase Postgres (messages, facts, summaries,
                     │   persona_versions, memory_jobs, rate_limits)
                     └─ NIM: chat + embedding (satu key, server-side)
```

## 4. Struktur folder

```
companion/
├─ app/
│  ├─ login/page.tsx
│  ├─ (app)/layout.tsx
│  ├─ (app)/chat/page.tsx
│  ├─ (app)/memory/page.tsx
│  ├─ (app)/persona/page.tsx
│  └─ api/
│     ├─ chat/route.ts
│     ├─ history/route.ts
│     ├─ memory/route.ts
│     ├─ persona/route.ts
│     ├─ export/route.ts
│     └─ cron/backup/route.ts
├─ lib/
│  ├─ model/chat.ts          # interface + factory
│  ├─ model/nim.ts           # implementasi NIM
│  ├─ memory/context.ts      # perakit konteks
│  ├─ memory/retrieve.ts     # pencarian vektor
│  ├─ memory/summarize.ts
│  ├─ memory/facts.ts
│  ├─ memory/jobs.ts         # enqueue, retry, status
│  ├─ db/client.ts
│  ├─ db/queries.ts
│  ├─ auth/cookie.ts
│  ├─ auth/throttle.ts
│  └─ persona/seed.ts
├─ persona/character.md      # seed persona (versi awal)
├─ supabase/migrations/
├─ public/                   # ikon, manifest
├─ docs/
└─ proxy.ts
```

## 5. Data model

```sql
create extension if not exists vector;

create table messages (
  id            uuid primary key default gen_random_uuid(),
  role          text not null check (role in ('user', 'assistant')),
  content       text not null,
  embedding     vector(1024),
  summarized_at timestamptz,
  created_at    timestamptz not null default now()
);

create index messages_created_at_idx on messages (created_at desc);
create index messages_embedding_idx on messages
  using hnsw (embedding vector_cosine_ops);

create table facts (
  id         uuid primary key default gen_random_uuid(),
  key        text not null unique,
  value      text not null,
  updated_at timestamptz not null default now()
);

create table summaries (
  id           uuid primary key default gen_random_uuid(),
  content      text not null,
  covers_until timestamptz not null,
  created_at   timestamptz not null default now()
);

create table persona_versions (
  id         uuid primary key default gen_random_uuid(),
  content    text not null,
  note       text,
  created_at timestamptz not null default now()
);

create table memory_jobs (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('summarize', 'facts', 'embed')),
  status     text not null default 'pending'
             check (status in ('pending', 'running', 'done', 'failed')),
  attempts   int not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);

create table rate_limits (
  key          text not null,
  window_start timestamptz not null,
  count        int not null default 0,
  primary key (key, window_start)
);

create table login_attempts (
  ip           text not null,
  attempted_at timestamptz not null default now()
);
```

Catatan:

- Dimensi `vector(1024)` mengikuti model embedding NIM yang dipilih; sesuaikan bila model berganti.
- RLS aktif di semua tabel; akses hanya lewat service key di server.
- `login_attempts` dan `rate_limits` dibersihkan oleh cron harian.

## 6. API

| Route | Method | Fungsi |
|---|---|---|
| `/api/login` | POST | Verifikasi passphrase, set cookie |
| `/api/logout` | POST | Hapus cookie |
| `/api/chat` | POST | Kirim pesan; balasan `text/event-stream` |
| `/api/history` | GET | Muat pesan (`?before=<iso>&limit=50`) |
| `/api/memory` | GET | Fakta, ringkasan, status job |
| `/api/memory/facts/:id` | DELETE | Hapus fakta |
| `/api/persona` | GET/POST | Baca / simpan versi persona baru |
| `/api/export` | GET | Unduh JSON lengkap |
| `/api/cron/backup` | GET | Snapshot harian (header `x-cron-secret`) |

**Kontrak `/api/chat`:**

```
request  : { message: string }
response : text/event-stream
event data: { type: "delta", text: string }
            { type: "done", messageId: string }
            { type: "error", code: "RATE_LIMIT" | "MODEL" | "TIMEOUT", retryable: boolean }
```

## 7. Model adapter

```ts
export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

export interface ChatModel {
  stream(messages: Msg[], opts?: { temperature?: number; maxTokens?: number }): AsyncIterable<string>;
}

export interface Embedder {
  embed(texts: string[], kind: 'query' | 'passage'): Promise<number[][]>;
}
```

Implementasi NIM memakai SDK `openai` dengan `baseURL: https://integrate.api.nvidia.com/v1`.

- Model chat dan embedding dipilih lewat env (`NIM_CHAT_MODEL`, `NIM_EMBED_MODEL`).
- Model embedding NIM tertentu (mis. `nvidia/nv-embedqa-e5-v5`) membutuhkan `input_type: 'query' | 'passage'`; hormati kontrak itu.
- 429/timeout: retry maksimal 3× dengan exponential backoff + jitter; setelah itu lempar error bertipe.
- Refusal (model menolak): diperlakukan sebagai `MODEL` error yang bisa ditampilkan halus, dan dicatat — bukan crash.

## 8. Pipeline memori

### 8.1 Perakit konteks

```
1. persona aktif (versi terbaru dari persona_versions, fallback ke seed)
2. maks 40 fakta, urut updated_at terbaru
3. maks 3 ringkasan terbaru
4. 5–8 pesan lama hasil retrieval (cosine similarity)
5. 20 pesan terakhir verbatim
6. pesan baru user
```

Anggaran token dijaga: bila melebihi batas, buang retrieval terlama lebih dulu, lalu ringkasan, lalu fakta paling lama.

### 8.2 Retrieval

- Saat pesan disimpan: embed dengan `kind: 'passage'`.
- Saat membalas: embed pesan user dengan `kind: 'query'`, cari `topK = 8` dengan skor minimum (mis. 0.35).
- Hasil dideduplikasi terhadap 20 pesan terakhir agar tidak dobel.
- Implementasi: RPC Postgres `match_messages(query_embedding, match_count, min_score)`.

### 8.3 Ringkasan

- Dipicu saat jumlah pesan belum diringkas ≥ 30.
- Ambil blok pesan, minta ringkasan 3–5 kalimat (fakta, emosi, keputusan, janji).
- Simpan `summaries`, set `summarized_at` pada pesan yang tercakup.
- Model ringkasan boleh lebih kecil/murah daripada model chat.

### 8.4 Fakta

- Dipicu saat pesan baru ≥ 20 sejak ekstraksi terakhir.
- Prompt meminta JSON: `[{ "key": "...", "value": "..." }]`.
- Upsert berdasarkan `key`; key dinormalisasi (huruf kecil, underscore).
- Fakta bertentangan: nilai baru menimpa, `updated_at` diperbarui.

### 8.5 Job & kegagalan

- Setelah balasan selesai, job didorong ke `memory_jobs` lalu diproses (`after()` di route handler).
- Job gagal: `status = 'failed'`, `attempts++`, `last_error` diisi.
- Saat app dibuka, job `pending`/`failed` dengan `attempts < 3` dicoba ulang.
- Status terlihat di `/memory`; tidak ada kegagalan senyap.

## 9. Keamanan

- Passphrase di-hash (argon2/bcrypt) di env; verifikasi `timingSafeEqual`.
- Cookie: `httpOnly`, `secure`, `sameSite=lax`, HMAC bertanda tangan, 90 hari.
- `proxy.ts` menolak semua route kecuali `/login` dan `/api/login`.
- Throttle login: 5 percobaan / 15 menit / IP, dicatat di `login_attempts`.
- Rate limit chat: 60 pesan/jam per sesi (`rate_limits`).
- Tidak ada isi pesan di log; hanya metadata (durasi, status, kode error).
- `CRON_SECRET` melindungi `/api/cron/backup`.
- Backup ditulis ke repo **privat** lewat GitHub Contents API; token hanya di env.

## 10. Deployment

1. Supabase: buat project, jalankan migrasi, aktifkan pgvector.
2. Vercel: hubungkan repo, set env (`NIM_API_KEY`, `NIM_CHAT_MODEL`, `NIM_EMBED_MODEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `APP_PASSPHRASE_HASH`, `COOKIE_SECRET`, `CRON_SECRET`, `BACKUP_GITHUB_TOKEN`, `BACKUP_REPO`).
3. Cron harian: `/api/cron/backup` (Vercel Hobby: sekali sehari).
4. Domain: subdomain pribadi; HTTPS otomatis.

## 11. Observability

- Vercel logs untuk error route (tanpa isi pesan).
- `memory_jobs` sebagai sumber status pipeline.
- `/memory` menampilkan: jumlah fakta, ringkasan terakhir, job gagal, waktu backup terakhir.
- Tidak ada layanan monitoring pihak ketiga di v1.

## 12. Mode kegagalan

| Kejadian | Perilaku |
|---|---|
| NIM 429 | Retry + backoff; bila gagal, pesan "lagi ramai, coba lagi" + tombol coba |
| NIM timeout | Sama; pesan user tetap tersimpan |
| Stream putus | Simpan bagian yang sudah diterima; tandai `partial` di metadata |
| Supabase down | Chat berhenti dengan pesan jelas; tidak ada penulisan setengah jadi |
| Job memori gagal | Dicatat, di-retry, terlihat di `/memory` |
| Backup gagal | Status di `/memory`; cron berikutnya mencoba lagi |
| Key bocor | Rotasi key; cookie di-invalidate dengan mengganti `COOKIE_SECRET` |
