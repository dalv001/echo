create table public.memories (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 source_type text not null default 'screenshot',
 category text not null check (category in ('trip','event_expense','reminder','note')),
 title text not null check (length(title) between 1 and 180),
 summary text not null default '', details jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.memories enable row level security;
grant select, insert, update, delete on public.memories to authenticated;
create policy memory_select on public.memories for select to authenticated using ((select auth.uid()) = owner_id);
create policy memory_insert on public.memories for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy memory_update on public.memories for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy memory_delete on public.memories for delete to authenticated using ((select auth.uid()) = owner_id);
