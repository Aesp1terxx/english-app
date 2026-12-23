-- Этап 4.3: социальные функции. Можно запускать повторно.
begin;
create table if not exists public.public_profiles (
  user_id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  avatar_data text check (length(avatar_data) < 200000),
  banner_data text check (length(banner_data) < 500000),
  bio text check (length(bio) <= 200),
  levels jsonb not null default '{}', streak int not null default 0, badges jsonb not null default '[]',
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users on delete cascade,
  addressee_id uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index if not exists friendships_pair on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create table if not exists public.shared_packs (
  id text primary key check (length(id) between 16 and 40),
  author_id uuid not null references auth.users on delete cascade,
  author_name text, title text not null, lang text not null default 'en',
  kind text not null check (kind in ('cards','practice')),
  payload jsonb not null check (octet_length(payload::text) < 300000),
  created_at timestamptz not null default now()
);
alter table public.public_profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.shared_packs enable row level security;
drop policy if exists pp_read on public.public_profiles;
create policy pp_read on public.public_profiles for select to authenticated using (is_public or auth.uid() = user_id);
drop policy if exists pp_own on public.public_profiles;
create policy pp_own on public.public_profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists fr_read on public.friendships;
create policy fr_read on public.friendships for select to authenticated using (auth.uid() in (requester_id, addressee_id));
drop policy if exists fr_add on public.friendships;
create policy fr_add on public.friendships for insert to authenticated with check (auth.uid() = requester_id and status = 'pending'
  and exists (select 1 from public.public_profiles p where p.user_id = addressee_id and p.is_public)
  and exists (select 1 from public.public_profiles p where p.user_id = requester_id and p.is_public));
drop policy if exists fr_accept on public.friendships;
create policy fr_accept on public.friendships for update to authenticated using (auth.uid() = addressee_id) with check (auth.uid() = addressee_id and status = 'accepted');
drop policy if exists fr_del on public.friendships;
create policy fr_del on public.friendships for delete to authenticated using (auth.uid() in (requester_id, addressee_id));
drop policy if exists sp_own on public.shared_packs;
create policy sp_own on public.shared_packs for all to authenticated using (auth.uid() = author_id) with check (auth.uid() = author_id);
revoke update on public.friendships from anon, authenticated;
grant update (status) on public.friendships to authenticated;
-- Чужой набор читается только по точному id: список всех наборов получить нельзя.
create or replace function public.get_shared_pack(pack_id text) returns setof public.shared_packs
language sql security definer set search_path = '' as $$ select * from public.shared_packs where id = pack_id $$;
revoke all on function public.get_shared_pack(text) from public, anon;
grant execute on function public.get_shared_pack(text) to authenticated;
commit;
