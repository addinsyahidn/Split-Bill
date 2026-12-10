-- Jalankan sekali di Supabase: SQL Editor -> New query -> Run

create table if not exists plays (
  id          uuid primary key,
  created_at  timestamptz not null default now(),
  decisions   int  not null check (decisions >= 0),
  integrity   int  not null check (integrity between 0 and 100),
  relation    int  not null check (relation between 0 and 100),
  outcome     text not null check (outcome in ('selesai','kalah_integritas','kalah_relasi','kalah_keduanya')),
  history     jsonb not null default '[]'::jsonb
);

create table if not exists feedback (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  play_id     uuid references plays(id) on delete cascade,
  rating      int  not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 500)
);

-- Tabel hanya diakses lewat backend (koneksi langsung), bukan dari browser.
alter table plays enable row level security;
alter table feedback enable row level security;
