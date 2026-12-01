-- TerminRadar — sesje info-kierowca.pl
create table if not exists public.portal_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade unique,
  encrypted_data  text not null,
  expires_at      timestamptz not null,
  last_used_at    timestamptz not null default now(),
  status          text not null default 'active'
    check (status in ('active', 'expired', 'invalid', 'needs_reauth')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger portal_sessions_set_updated_at
  before update on public.portal_sessions
  for each row execute function public.set_updated_at();

alter table public.portal_sessions enable row level security;

create policy "Users can view own session status"
  on public.portal_sessions
  for select
  to authenticated
  using (auth.uid() = user_id);

alter table public.monitors
  add column if not exists auto_book boolean not null default false;
