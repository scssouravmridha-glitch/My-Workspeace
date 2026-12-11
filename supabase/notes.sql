-- =====================================================================
--  মাই নোট (My Note) — ক্লাউডে সেভের জন্য (একবার Run করলেই হবে)
--  Supabase → SQL Editor → New query → এই লেখা পেস্ট → Run
--  প্রতিটি নোট শুধু যে লিখেছে সে-ই দেখে ও বদলাতে পারে। বারবার Run করলেও সমস্যা নেই।
-- =====================================================================
create table if not exists public.mw_notes (
  id         text primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null default 'note',          -- note | folder
  data       jsonb not null default '{}'::jsonb,
  updated    bigint not null default 0,              -- মিলিসেকেন্ড, নতুনটা জেতে
  deleted    boolean not null default false
);
create index if not exists mw_notes_user_upd on public.mw_notes (user_id, updated);
alter table public.mw_notes enable row level security;
drop policy if exists "notes own" on public.mw_notes;
create policy "notes own" on public.mw_notes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.mw_notes to authenticated;
