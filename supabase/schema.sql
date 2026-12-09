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

-- কোন ইউজার কোন অ্যাপ দেখবে (সুপার অ্যাডমিন সব দেখে; সাধারণ ইউজার শুধু এখানে দেওয়াগুলো)
alter table public.mw_profiles add column if not exists apps text[] not null default '{}';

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

-- এই অ্যাপ খোলার অনুমতি আছে কি? (সুপার অ্যাডমিন = সব; ইউজার = mw_profiles.apps এ থাকলে)
-- My Doc এর ডাটা app_key 'documents' নামে থাকে, অনুমতির নাম 'mydoc'
create or replace function public.mw_can_app(k text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mw_profiles where id = auth.uid() and status = 'active'
    and (role = 'admin' or (case when k = 'documents' then 'mydoc' else k end) = any (apps)));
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
    new.apps := old.apps;
  end if;
  -- শেষ সুপার অ্যাডমিনকে সরানো/বন্ধ করা যাবে না (অন্তত একজন থাকতেই হবে)
  if old.role = 'admin' and old.status = 'active' and (new.role <> 'admin' or new.status <> 'active')
     and not exists (select 1 from public.mw_profiles where role = 'admin' and status = 'active' and id <> old.id) then
    raise exception 'At least one active super admin is required';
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
grant execute on function public.mw_can_app(text) to authenticated;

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

-- =====================================================================
--  ডকুমেন্ট অ্যাপের ইঞ্জিন (Documents) — শিট, সেটিং, ফাইল
--  ডকুমেন্টের এডিটর ব্রাউজারে চলে; তার ডাটা এই gas_* টেবিলগুলোতে থাকে।
--  লেখা হয় শুধু gas_commit() দিয়ে (একসাথে সব, নয়তো কিছুই না)।
--  সব সক্রিয় (active) অ্যাকাউন্ট ডকুমেন্ট দেখতে ও লিখতে পারে।
-- =====================================================================
create table if not exists public.gas_sheets (
  app_key text not null, name text not null, idx int not null default 0,
  data jsonb not null default '[]'::jsonb, meta jsonb not null default '{}'::jsonb,
  version bigint not null default 1, updated_at timestamptz not null default now(), updated_by uuid,
  chunks text[],
  primary key (app_key, name)
);
alter table public.gas_sheets add column if not exists chunks text[];
create table if not exists public.gas_props (
  app_key text not null, scope text not null default 'script', key text not null, value text,
  updated_at timestamptz not null default now(), updated_by uuid,
  primary key (app_key, scope, key)
);
create table if not exists public.gas_files (
  id text primary key, app_key text not null, name text not null default '', mime text not null default 'application/octet-stream',
  is_folder boolean not null default false, parent_id text, path text, size bigint not null default 0,
  description text not null default '', trashed boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid
);
create index if not exists gas_files_parent on public.gas_files (app_key, parent_id, name);
create table if not exists public.gas_versions (
  app_key text not null, name text not null, version bigint not null default 1,
  updated_at timestamptz not null default now(), updated_by uuid,
  primary key (app_key, name)
);
create table if not exists public.gas_locks (app_key text primary key, holder text, until_at timestamptz not null default now());
create table if not exists public.gas_aliases (sheet_id text primary key, app_key text not null, note text not null default '');
create table if not exists public.gas_chunks (
  app_key text not null, name text not null, h text not null, data jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(), primary key (app_key, name, h)
);

alter table public.gas_sheets   enable row level security;
alter table public.gas_props    enable row level security;
alter table public.gas_files    enable row level security;
alter table public.gas_versions enable row level security;
alter table public.gas_locks    enable row level security;
alter table public.gas_aliases  enable row level security;
alter table public.gas_chunks   enable row level security;
drop policy if exists mw_gs_read on public.gas_sheets;
drop policy if exists mw_gp_read on public.gas_props;
drop policy if exists mw_gf_all  on public.gas_files;
drop policy if exists mw_gv_read on public.gas_versions;
drop policy if exists mw_ga_read on public.gas_aliases;
drop policy if exists mw_gc_read on public.gas_chunks;
create policy mw_gs_read on public.gas_sheets   for select to authenticated using (public.mw_can_app(app_key));
create policy mw_gp_read on public.gas_props    for select to authenticated using (public.mw_can_app(app_key) and (scope = 'script' or scope = 'user:' || auth.uid()::text));
create policy mw_gf_all  on public.gas_files    for all    to authenticated using (public.mw_can_app(app_key)) with check (public.mw_can_app(app_key));
create policy mw_gv_read on public.gas_versions for select to authenticated using (public.mw_can_app(app_key));
create policy mw_ga_read on public.gas_aliases  for select to authenticated using (public.mw_is_active());
create policy mw_gc_read on public.gas_chunks   for select to authenticated using (public.mw_can_app(app_key));

create or replace function public.gas_put_chunk(p_app text, p_name text, p_h text, p_data jsonb, p_via text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.mw_can_app(p_app) then raise exception 'No access'; end if;
  if jsonb_typeof(p_data) is distinct from 'array' then raise exception 'Bad sheet part'; end if;
  insert into public.gas_chunks (app_key, name, h, data) values (p_app, p_name, p_h, p_data)
  on conflict (app_key, name, h) do update set created_at = now();
end $$;

create or replace function public.gas_chunks_gc(p_app text, p_name text) returns void
language sql security definer set search_path = public as $$
  delete from public.gas_chunks g where g.app_key = p_app and g.name = p_name and g.created_at < now() - interval '15 minutes'
    and not exists (select 1 from public.gas_sheets s where s.app_key = p_app and s.name = p_name and g.h = any (coalesce(s.chunks, '{}'::text[])));
$$;

-- একটা কাজের সব পরিবর্তন একসাথে সেভ; মাঝখানে অন্য কেউ একই শিট বদলালে 'SCS_CONFLICT' (ব্রাউজার আবার চেষ্টা করে)
create or replace function public.gas_commit(p_app text, p_sheets jsonb, p_props jsonb, p_audit jsonb, p_via text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s jsonb; p jsonb; cur bigint; out jsonb := '{}'::jsonb; v bigint; ch text[]; v_uid uuid := auth.uid();
begin
  if not public.mw_can_app(p_app) then raise exception 'No access'; end if;
  for s in select * from jsonb_array_elements(coalesce(p_sheets, '[]'::jsonb)) loop
    select version into cur from public.gas_sheets where app_key = p_app and name = s ->> 'name' for update;
    if coalesce(cur, 0) <> coalesce((s ->> 'base')::bigint, 0) then raise exception 'SCS_CONFLICT %', s ->> 'name'; end if;
    ch := null;
    if jsonb_typeof(s -> 'chunks') = 'array' then
      ch := array(select jsonb_array_elements_text(s -> 'chunks'));
      if exists (select 1 from unnest(ch) as x(hh) where not exists (
          select 1 from public.gas_chunks g where g.app_key = p_app and g.name = s ->> 'name' and g.h = x.hh)) then
        raise exception 'SCS_CONFLICT % (missing part)', s ->> 'name';
      end if;
    end if;
    if coalesce((s ->> 'deleted')::boolean, false) then
      delete from public.gas_sheets where app_key = p_app and name = s ->> 'name';
      delete from public.gas_chunks where app_key = p_app and name = s ->> 'name';
      v := coalesce(cur, 0) + 1;
    elsif cur is null then
      insert into public.gas_sheets (app_key, name, idx, data, meta, version, updated_by, chunks)
      values (p_app, s ->> 'name', coalesce((s ->> 'idx')::int, 0), case when ch is null then coalesce(s -> 'data', '[]'::jsonb) else '[]'::jsonb end,
              coalesce(s -> 'meta', '{}'::jsonb), 1, v_uid, ch);
      v := 1;
    else
      update public.gas_sheets set
        data = case when ch is not null then '[]'::jsonb else coalesce(s -> 'data', data) end,
        chunks = case when ch is not null then ch when s ? 'data' then null else chunks end,
        meta = coalesce(s -> 'meta', meta), idx = coalesce((s ->> 'idx')::int, idx), version = version + 1, updated_at = now(), updated_by = v_uid
      where app_key = p_app and name = s ->> 'name' returning version into v;
    end if;
    perform public.gas_chunks_gc(p_app, s ->> 'name');
    insert into public.gas_versions (app_key, name, version, updated_at, updated_by) values (p_app, s ->> 'name', v, now(), v_uid)
    on conflict (app_key, name) do update set version = excluded.version, updated_at = now(), updated_by = v_uid;
    out := out || jsonb_build_object(s ->> 'name', v);
  end loop;
  for p in select * from jsonb_array_elements(coalesce(p_props, '[]'::jsonb)) loop
    if (p ->> 'scope') <> 'script' and (p ->> 'scope') <> 'user:' || v_uid::text then continue; end if;
    if p -> 'value' is null or jsonb_typeof(p -> 'value') = 'null' then
      delete from public.gas_props where app_key = p_app and scope = p ->> 'scope' and key = p ->> 'key';
    else
      insert into public.gas_props (app_key, scope, key, value, updated_at, updated_by) values (p_app, p ->> 'scope', p ->> 'key', p ->> 'value', now(), v_uid)
      on conflict (app_key, scope, key) do update set value = excluded.value, updated_at = now(), updated_by = v_uid;
    end if;
  end loop;
  if jsonb_array_length(coalesce(p_props, '[]'::jsonb)) > 0 then
    insert into public.gas_versions (app_key, name, version, updated_at, updated_by) values (p_app, '#props', 1, now(), v_uid)
    on conflict (app_key, name) do update set version = public.gas_versions.version + 1, updated_at = now(), updated_by = v_uid;
  end if;
  return out;
end $$;

create or replace function public.gas_lock(p_app text, p_holder text, p_wait_ms int default 10000, p_ttl_ms int default 30000)
returns boolean language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := clock_timestamp(); ok boolean;
begin
  if not public.mw_can_app(p_app) then raise exception 'No access'; end if;
  insert into public.gas_locks (app_key, holder, until_at) values (p_app, null, now() - interval '1 second') on conflict (app_key) do nothing;
  loop
    update public.gas_locks set holder = p_holder, until_at = clock_timestamp() + make_interval(secs => least(p_ttl_ms, 120000) / 1000.0)
     where app_key = p_app and (until_at < clock_timestamp() or holder = p_holder)
    returning true into ok;
    if ok then return true; end if;
    if clock_timestamp() - t0 > make_interval(secs => least(p_wait_ms, 25000) / 1000.0) then return false; end if;
    perform pg_sleep(0.15);
  end loop;
end $$;
create or replace function public.gas_unlock(p_app text, p_holder text) returns void
language sql security definer set search_path = public as $$
  update public.gas_locks set until_at = now() - interval '1 second' where app_key = p_app and holder = p_holder;
$$;

revoke execute on function public.gas_commit(text, jsonb, jsonb, jsonb, text), public.gas_put_chunk(text, text, text, jsonb, text),
  public.gas_lock(text, text, int, int), public.gas_unlock(text, text) from public, anon;
revoke execute on function public.gas_chunks_gc(text, text) from public, anon, authenticated;
grant execute on function public.gas_commit(text, jsonb, jsonb, jsonb, text), public.gas_put_chunk(text, text, text, jsonb, text),
  public.gas_lock(text, text, int, int), public.gas_unlock(text, text) to authenticated;
grant select on public.gas_sheets, public.gas_props, public.gas_versions, public.gas_aliases, public.gas_chunks to authenticated;
grant select, insert, update, delete on public.gas_files to authenticated;
revoke all on public.gas_sheets, public.gas_props, public.gas_files, public.gas_versions, public.gas_locks, public.gas_aliases, public.gas_chunks from anon;

-- ডকুমেন্টের ফাইল (PDF ইত্যাদি) — প্রাইভেট bucket "mw-files"
insert into storage.buckets (id, name, public) values ('mw-files', 'mw-files', false)
on conflict (id) do nothing;
drop policy if exists "mw files read"   on storage.objects;
drop policy if exists "mw files insert" on storage.objects;
drop policy if exists "mw files update" on storage.objects;
drop policy if exists "mw files delete" on storage.objects;
create policy "mw files read"   on storage.objects for select to authenticated using (bucket_id = 'mw-files' and public.mw_is_active());
create policy "mw files insert" on storage.objects for insert to authenticated with check (bucket_id = 'mw-files' and public.mw_is_active());
create policy "mw files update" on storage.objects for update to authenticated using (bucket_id = 'mw-files' and public.mw_is_active());
create policy "mw files delete" on storage.objects for delete to authenticated using (bucket_id = 'mw-files' and public.mw_is_active());

-- ---------------------------------------------------------------- realtime (লাইভ আপডেট)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mw_records') then
    alter publication supabase_realtime add table public.mw_records;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mw_settings') then
    alter publication supabase_realtime add table public.mw_settings;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mw_profiles') then
    alter publication supabase_realtime add table public.mw_profiles;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'gas_versions') then
    alter publication supabase_realtime add table public.gas_versions;
  end if;
exception when undefined_object then
  raise notice 'supabase_realtime publication not found; live updates disabled';
end $$;

-- শেষ ✔  এখন ওয়েবসাইটে গিয়ে নিজের অ্যাকাউন্ট খুলুন — প্রথম অ্যাকাউন্ট Super admin হবে।
