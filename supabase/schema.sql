-- =====================================================================
--  My Workspace — Supabase ডাটাবেস
--  Supabase → SQL Editor → New query → এই ফাইলের সবটুকু পেস্ট করে Run চাপুন।
--  বারবার Run করলেও সমস্যা নেই (আগের ডাটা মুছবে না)।
--
--  টেবিল:
--    mw_profiles  — ইউজার (নাম, ছবি, রোল, অনুমোদন)
--    mw_records   — সব অ্যাপের সব ডাটা (app = কোন অ্যাপ, kind = কী ধরনের, data = বাকি সব)
--                   নতুন অ্যাপ বানাতে নতুন টেবিল লাগে না।
--    mw_settings  — সিস্টেম সেটিংস ('system') ও প্রতিটি অ্যাপের সেটিংস ('app:<key>')
--    mw_activity  — কে কখন কী করেছে (নিজে থেকে লেখা হয়)
--    storage: mw-media — লোগো, প্রোফাইল ছবি, প্যাড, সিল, স্বাক্ষর
--  প্রথম যে অ্যাকাউন্ট খোলা হবে সেটা নিজে থেকেই Admin হবে।
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables
create table if not exists public.mw_profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  full_name     text not null default '',
  phone         text not null default '',
  designation   text not null default '',
  avatar_url    text not null default '',
  signature_url text not null default '',
  role          text not null default 'member' check (role in ('admin', 'member')),
  status        text not null default 'pending' check (status in ('active', 'pending', 'disabled')),
  prefs         jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.mw_config (
  key   text primary key,
  value jsonb
);
insert into public.mw_config (key, value) values ('require_approval', 'true'::jsonb) on conflict (key) do nothing;

create table if not exists public.mw_records (
  id          uuid primary key default gen_random_uuid(),
  app         text not null,
  kind        text not null default 'item',
  title       text not null default '',
  ref_no      text not null default '',
  folder      text not null default '',
  subfolder   text not null default '',
  status      text not null default '',
  amount      numeric not null default 0,
  doc_date    date,
  parent_id   uuid,
  data        jsonb not null default '{}'::jsonb,
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  updated_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists mw_records_app_kind_idx on public.mw_records (app, kind);
create index if not exists mw_records_parent_idx  on public.mw_records (parent_id);
create index if not exists mw_records_updated_idx on public.mw_records (updated_at desc);
create index if not exists mw_records_ref_idx     on public.mw_records (app, ref_no);

create table if not exists public.mw_settings (
  key        text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.mw_activity (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  user_id   uuid,
  user_name text,
  action    text,
  app       text,
  kind      text,
  record_id uuid,
  title     text,
  before    jsonb,
  after     jsonb
);
create index if not exists mw_activity_at_idx on public.mw_activity (at desc);

-- ---------------------------------------------------------------- helpers
create or replace function public.mw_is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mw_profiles where id = auth.uid() and status = 'active');
$$;

create or replace function public.mw_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mw_profiles where id = auth.uid() and status = 'active' and role = 'admin');
$$;

-- নতুন অ্যাকাউন্ট → প্রোফাইল (প্রথমজন Admin)
create or replace function public.mw_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  has_admin boolean;
  need_ok   boolean;
begin
  select exists (select 1 from public.mw_profiles where role = 'admin' and status = 'active') into has_admin;
  select coalesce((select (value)::text::boolean from public.mw_config where key = 'require_approval'), true) into need_ok;
  insert into public.mw_profiles (id, email, full_name, phone, role, status)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    case when has_admin then 'member' else 'admin' end,
    case when not has_admin then 'active' when need_ok then 'pending' else 'active' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists mw_on_auth_user_created on auth.users;
create trigger mw_on_auth_user_created after insert on auth.users
  for each row execute function public.mw_handle_new_user();

-- আগে থেকে থাকা ইউজারদের প্রোফাইল (দ্বিতীয়বার Run করলে)
insert into public.mw_profiles (id, email, role, status)
select u.id, u.email, 'member', 'pending' from auth.users u
where not exists (select 1 from public.mw_profiles p where p.id = u.id)
on conflict (id) do nothing;
-- কোনো Admin না থাকলে সবচেয়ে পুরনো ইউজারকে Admin করা
update public.mw_profiles set role = 'admin', status = 'active'
where id = (select id from public.mw_profiles order by created_at limit 1)
  and not exists (select 1 from public.mw_profiles where role = 'admin' and status = 'active');

-- সাধারণ ইউজার নিজের role/status বদলাতে পারবে না
create or replace function public.mw_profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.mw_is_admin() then
    new.role := old.role;
    new.status := old.status;
  end if;
  new.email := old.email;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists mw_profiles_guard on public.mw_profiles;
create trigger mw_profiles_guard before update on public.mw_profiles
  for each row execute function public.mw_profiles_guard();

-- রেকর্ডে সময় ও কে বদলেছে
create or replace function public.mw_records_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  if tg_op = 'INSERT' then new.created_by := coalesce(new.created_by, auth.uid()); end if;
  if tg_op = 'UPDATE' then new.created_by := old.created_by; new.created_at := old.created_at; end if;
  return new;
end $$;
drop trigger if exists mw_records_touch on public.mw_records;
create trigger mw_records_touch before insert or update on public.mw_records
  for each row execute function public.mw_records_touch();

-- অ্যাক্টিভিটি লগ (ডকুমেন্টের বড় ডাটা বাদ দিয়ে)
create or replace function public.mw_records_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r  public.mw_records;
  nm text;
begin
  r := case when tg_op = 'DELETE' then old else new end;
  select nullif(full_name, '') into nm from public.mw_profiles where id = auth.uid();
  insert into public.mw_activity (user_id, user_name, action, app, kind, record_id, title, before, after)
  values (
    auth.uid(), coalesce(nm, (select email from public.mw_profiles where id = auth.uid()), 'system'),
    lower(tg_op), r.app, r.kind, r.id,
    nullif(concat_ws(' — ', nullif(r.ref_no, ''), nullif(r.title, '')), ''),
    case when tg_op <> 'INSERT' and old.kind <> 'doc' then to_jsonb(old) - 'data' || jsonb_build_object('data', old.data) else null end,
    case when tg_op <> 'DELETE' and new.kind <> 'doc' then to_jsonb(new) - 'data' || jsonb_build_object('data', new.data) else null end
  );
  return null;
end $$;
drop trigger if exists mw_records_log on public.mw_records;
create trigger mw_records_log after insert or update or delete on public.mw_records
  for each row execute function public.mw_records_log();

-- Admin: নতুন অ্যাকাউন্টে অনুমোদন লাগবে কিনা
create or replace function public.mw_set_require_approval(v boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.mw_is_admin() then raise exception 'admin only'; end if;
  insert into public.mw_config (key, value) values ('require_approval', to_jsonb(v))
  on conflict (key) do update set value = excluded.value;
end $$;

-- ---------------------------------------------------------------- RLS
alter table public.mw_profiles enable row level security;
alter table public.mw_records  enable row level security;
alter table public.mw_settings enable row level security;
alter table public.mw_activity enable row level security;
alter table public.mw_config   enable row level security;

drop policy if exists "profiles read"   on public.mw_profiles;
drop policy if exists "profiles update" on public.mw_profiles;
drop policy if exists "profiles delete" on public.mw_profiles;
create policy "profiles read"   on public.mw_profiles for select to authenticated using (id = auth.uid() or public.mw_is_active());
create policy "profiles update" on public.mw_profiles for update to authenticated using (id = auth.uid() or public.mw_is_admin()) with check (id = auth.uid() or public.mw_is_admin());
create policy "profiles delete" on public.mw_profiles for delete to authenticated using (public.mw_is_admin());

drop policy if exists "records read"   on public.mw_records;
drop policy if exists "records insert" on public.mw_records;
drop policy if exists "records update" on public.mw_records;
drop policy if exists "records delete" on public.mw_records;
create policy "records read"   on public.mw_records for select to authenticated using (public.mw_is_active());
create policy "records insert" on public.mw_records for insert to authenticated with check (public.mw_is_active());
create policy "records update" on public.mw_records for update to authenticated using (public.mw_is_active()) with check (public.mw_is_active());
create policy "records delete" on public.mw_records for delete to authenticated using (public.mw_is_active());

drop policy if exists "settings read"  on public.mw_settings;
drop policy if exists "settings write" on public.mw_settings;
drop policy if exists "settings update" on public.mw_settings;
create policy "settings read"   on public.mw_settings for select to authenticated using (public.mw_is_active());
create policy "settings write"  on public.mw_settings for insert to authenticated with check (public.mw_is_admin() or (key like 'app:%' and public.mw_is_active()));
create policy "settings update" on public.mw_settings for update to authenticated using (public.mw_is_admin() or (key like 'app:%' and public.mw_is_active())) with check (public.mw_is_admin() or (key like 'app:%' and public.mw_is_active()));

drop policy if exists "activity read"   on public.mw_activity;
drop policy if exists "activity delete" on public.mw_activity;
create policy "activity read"   on public.mw_activity for select to authenticated using (public.mw_is_active());
create policy "activity delete" on public.mw_activity for delete to authenticated using (public.mw_is_admin());

drop policy if exists "config read" on public.mw_config;
create policy "config read" on public.mw_config for select to authenticated using (public.mw_is_admin());

-- Data API তে টেবিলগুলো খোলা (শুধু লগইন করা ইউজার; আসল সুরক্ষা উপরের RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.mw_records, public.mw_settings to authenticated;
grant select, update, delete on public.mw_profiles to authenticated;
grant select, delete on public.mw_activity to authenticated;
grant select on public.mw_config to authenticated;
revoke all on public.mw_records, public.mw_settings, public.mw_profiles, public.mw_activity, public.mw_config from anon;
grant execute on function public.mw_is_active(), public.mw_is_admin(), public.mw_set_require_approval(boolean) to authenticated;

-- ---------------------------------------------------------------- storage (ছবি)
insert into storage.buckets (id, name, public) values ('mw-media', 'mw-media', true)
on conflict (id) do update set public = true;

drop policy if exists "mw media read"   on storage.objects;
drop policy if exists "mw media insert" on storage.objects;
drop policy if exists "mw media update" on storage.objects;
drop policy if exists "mw media delete" on storage.objects;
create policy "mw media read"   on storage.objects for select using (bucket_id = 'mw-media');
create policy "mw media insert" on storage.objects for insert to authenticated with check (bucket_id = 'mw-media' and public.mw_is_active());
create policy "mw media update" on storage.objects for update to authenticated using (bucket_id = 'mw-media' and public.mw_is_active());
create policy "mw media delete" on storage.objects for delete to authenticated using (bucket_id = 'mw-media' and public.mw_is_active());

-- ---------------------------------------------------------------- realtime (লাইভ আপডেট)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mw_records') then
    alter publication supabase_realtime add table public.mw_records;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mw_settings') then
    alter publication supabase_realtime add table public.mw_settings;
  end if;
exception when undefined_object then
  raise notice 'supabase_realtime publication not found; live updates disabled';
end $$;

-- শেষ ✔  এখন ওয়েবসাইটে গিয়ে নিজের অ্যাকাউন্ট খুলুন — প্রথম অ্যাকাউন্ট Admin হবে।
