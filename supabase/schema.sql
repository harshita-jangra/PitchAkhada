-- Supabase > SQL Editor mein yeh poora chalao.
-- Pitch ka text ya dhandhe ke asli numbers save nahi hote, sirf naam aur score.
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  player text not null check (char_length(player) between 1 and 20),
  business text not null check (business in ('chai', 'momos', 'tiffin', 'coaching', 'boutique', 'custom')),
  level text not null check (level in ('aasan', 'asli', 'khatarnak')),
  total int not null check (total between 0 and 100),
  jhol int not null check (jhol between 0 and 100),
  title text not null,
  created_at timestamptz not null default now()
);
create index if not exists games_total_idx on public.games (total desc, created_at);

-- Browser se seedha koi padh ya likh na sake. Sirf hamara server (service role key) karta hai.
alter table public.games enable row level security;
