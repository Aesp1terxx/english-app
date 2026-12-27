-- Секретные ссылки на закрытые профили. Запускать после 20261223. Можно повторно.
begin;
create table if not exists public.profile_links (
  user_id uuid primary key references public.public_profiles(user_id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', '')
);
alter table public.profile_links enable row level security;
drop policy if exists pl_own on public.profile_links;
create policy pl_own on public.profile_links for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create or replace function public.get_profile_by_link(link_token text) returns setof public.public_profiles
language sql security definer set search_path = '' as $$
  select p.* from public.public_profiles p join public.profile_links l on l.user_id = p.user_id where l.token = link_token
$$;
revoke all on function public.get_profile_by_link(text) from public, anon;
grant execute on function public.get_profile_by_link(text) to authenticated;
commit;
