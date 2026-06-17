-- Tasks app schema. Paste this into the Supabase SQL Editor and click "Run".
-- Safe to re-run: it uses "if not exists" / "drop policy if exists".

-- ---- tables ---------------------------------------------------------------
create table if not exists public.lists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name        text not null,
  position    int  not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  list_id     uuid references public.lists (id) on delete set null,
  title       text not null,
  notes       text,
  completed   boolean not null default false,
  due_date    timestamptz,
  priority    smallint not null default 0,  -- 0 none, 1 low, 2 medium, 3 high
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists tasks_user_idx on public.tasks (user_id);
create index if not exists tasks_list_idx on public.tasks (list_id);
create index if not exists lists_user_idx on public.lists (user_id);

-- ---- row level security ---------------------------------------------------
-- Each user can only see and change their own rows.
alter table public.lists enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "own lists" on public.lists;
create policy "own lists" on public.lists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own tasks" on public.tasks;
create policy "own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---- realtime -------------------------------------------------------------
-- Lets other devices update live. Ignore errors if already added.
do $$
begin
  alter publication supabase_realtime add table public.tasks;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.lists;
exception when duplicate_object then null;
end $$;
