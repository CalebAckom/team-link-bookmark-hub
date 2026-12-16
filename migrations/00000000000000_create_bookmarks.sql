-- create bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  title text not null check (char_length(title) between 1 and 180),
  url text not null check (char_length(url) <= 2048),
  notes text check (notes is null or char_length(notes) <= 2000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Explicit grants: signed-in users only. RLS remains the final authorization boundary.
grant usage on schema public to authenticated;
revoke all on table public.bookmarks from anon;
grant select, insert, update, delete on table public.bookmarks to authenticated;

alter table public.bookmarks enable row level security;
alter table public.bookmarks force row level security;

create policy bookmarks_select_own
  on public.bookmarks for select to authenticated
  using (owner_id = (select auth.uid()));

create policy bookmarks_insert_own
  on public.bookmarks for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy bookmarks_update_own
  on public.bookmarks for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy bookmarks_delete_own
  on public.bookmarks for delete to authenticated
  using (owner_id = (select auth.uid()));

create index if not exists bookmarks_owner_created_idx
  on public.bookmarks (owner_id, created_at desc);
