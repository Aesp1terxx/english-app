-- Идемпотентно: можно запускать повторно. Старые строки получают lang = en.
begin;
alter table public.flashcards add column if not exists lang text not null default 'en';
create index if not exists flashcards_user_lang_idx on public.flashcards (user_id, lang);
alter table public.notes add column if not exists lang text not null default 'en';
create index if not exists notes_user_lang_idx on public.notes (user_id, lang);
alter table public.errors add column if not exists lang text not null default 'en';
create index if not exists errors_user_lang_idx on public.errors (user_id, lang);
alter table public.practice_attempts add column if not exists lang text not null default 'en';
create index if not exists practice_attempts_user_lang_idx on public.practice_attempts (user_id, lang);
alter table public.srs_events add column if not exists lang text not null default 'en';
create index if not exists srs_events_user_lang_idx on public.srs_events (user_id, lang);
alter table public.lab_entries add column if not exists lang text not null default 'en';
create index if not exists lab_entries_user_lang_idx on public.lab_entries (user_id, lang);
commit;
