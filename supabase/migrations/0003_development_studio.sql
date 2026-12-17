create table if not exists public.development_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 request_text text not null check(length(request_text) between 5 and 12000),
 status text not null default 'pending' check(status in('pending','reviewing','approved','rejected','implemented')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists development_requests_user_created_idx on public.development_requests(user_id,created_at desc);
alter table public.development_requests enable row level security;
-- No client-side SELECT/INSERT policies: only the server-side Edge Function may write.
-- service_role bypasses RLS; admin authorization is checked in the Edge Function.
