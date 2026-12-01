-- =============================================================================
-- TerminRadar — schemat początkowy (MVP)
--
-- Tabele: profiles, monitors, found_slots, notifications
-- Każda tabela ma włączone Row Level Security: zalogowany użytkownik
-- widzi i zmienia wyłącznie własne dane.
--
-- found_slots i notifications zapisuje WYŁĄCZNIE serwer (klucz service_role,
-- który omija RLS) — użytkownik może je tylko czytać (i oznaczać jako przeczytane).
--
-- Uruchomienie: Supabase Dashboard → SQL Editor → wklej całość → Run
-- albo:          supabase db push   (Supabase CLI)
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Funkcje pomocnicze
-- -----------------------------------------------------------------------------

-- Automatyczna aktualizacja kolumny updated_at przy każdym UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- profiles — rozszerzenie auth.users
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text check (full_name is null or char_length(full_name) <= 120),
  -- Czy wysyłać e-maile o znalezionych terminach (powiadomienia w aplikacji są zawsze)
  email_notifications boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'Profil użytkownika (1:1 z auth.users).';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Profil tworzy się automatycznie przy rejestracji (hasło lub magic link).
-- security definer: funkcja działa z uprawnieniami właściciela, bo wywołuje ją
-- wewnętrzny proces Supabase Auth, a nie zalogowany użytkownik.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Zmiana adresu e-mail w Auth → aktualizacja kopii w profilu.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();


-- -----------------------------------------------------------------------------
-- monitors — obserwacje ustawione przez użytkownika
-- -----------------------------------------------------------------------------
create table public.monitors (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name                  text not null check (char_length(trim(name)) between 1 and 100),

  -- ID ośrodków WORD (zgodne z identyfikatorami portalu z terminami)
  organization_ids      integer[] not null
                        check (cardinality(organization_ids) between 1 and 20),

  -- Kategoria prawa jazdy
  category              text not null
                        check (category in ('AM','A1','A2','A','B1','B','BE','C1','C1E','C','CE','D1','D1E','D','DE','T')),

  exam_type             text not null check (exam_type in ('theory', 'practice', 'both')),

  date_from             date not null,
  date_to               date not null,

  -- Dni tygodnia wg ISO: 1 = poniedziałek … 7 = niedziela. Pusta tablica = dowolny dzień.
  preferred_weekdays    integer[] not null default '{}'
                        check (preferred_weekdays <@ array[1,2,3,4,5,6,7]),

  -- Przedział godzin (oba null = dowolna godzina)
  preferred_hours_from  time,
  preferred_hours_to    time,

  is_active             boolean not null default true,
  last_checked_at       timestamptz,   -- ustawiane przez worker sprawdzający terminy
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  constraint monitors_date_range_valid check (date_to >= date_from),
  constraint monitors_hours_both_or_none check (
    (preferred_hours_from is null) = (preferred_hours_to is null)
  ),
  constraint monitors_hours_range_valid check (
    preferred_hours_from is null or preferred_hours_from < preferred_hours_to
  )
);

comment on table public.monitors is 'Obserwacje terminów egzaminów ustawione przez użytkownika.';

create index monitors_user_id_idx on public.monitors (user_id);
-- Worker pobiera tylko aktywne obserwacje
create index monitors_active_idx on public.monitors (last_checked_at nulls first) where is_active;

-- updated_at zmienia się tylko przy edycji przez użytkownika — samo
-- sprawdzenie terminów (last_checked_at) go nie rusza.
create or replace function public.monitors_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (to_jsonb(new) - 'last_checked_at' - 'updated_at')
     is distinct from (to_jsonb(old) - 'last_checked_at' - 'updated_at') then
    new.updated_at = now();
  end if;
  return new;
end;
$$;

create trigger monitors_set_updated_at
  before update on public.monitors
  for each row execute function public.monitors_set_updated_at();


-- -----------------------------------------------------------------------------
-- found_slots — znalezione terminy pasujące do obserwacji
-- -----------------------------------------------------------------------------
create table public.found_slots (
  id                 uuid primary key default gen_random_uuid(),
  monitor_id         uuid not null references public.monitors (id) on delete cascade,
  user_id            uuid not null references auth.users (id) on delete cascade,
  organization_id    integer not null,
  organization_name  text not null,
  exam_type          text not null check (exam_type in ('theory', 'practice')),
  exam_datetime      timestamptz not null,
  category           text not null,
  raw_data           jsonb,
  notified           boolean not null default false,
  created_at         timestamptz not null default now(),

  -- Ten sam termin dla tej samej obserwacji zapisujemy tylko raz
  -- (worker robi upsert … on conflict do nothing → brak zdublowanych powiadomień).
  constraint found_slots_unique_per_monitor
    unique (monitor_id, organization_id, exam_type, exam_datetime)
);

comment on table public.found_slots is 'Historia znalezionych terminów. Zapis tylko po stronie serwera.';

create index found_slots_user_created_idx on public.found_slots (user_id, created_at desc);
create index found_slots_monitor_id_idx on public.found_slots (monitor_id);
create index found_slots_not_notified_idx on public.found_slots (created_at) where not notified;


-- -----------------------------------------------------------------------------
-- notifications — powiadomienia (e-mail + w aplikacji)
-- -----------------------------------------------------------------------------
create table public.notifications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  found_slot_id  uuid references public.found_slots (id) on delete cascade,
  type           text not null check (type in ('email', 'in_app')),
  title          text not null,
  message        text not null,
  is_read        boolean not null default false,
  created_at     timestamptz not null default now()
);

comment on table public.notifications is 'Powiadomienia użytkownika. Zapis tylko po stronie serwera.';

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where not is_read;
create index notifications_found_slot_id_idx on public.notifications (found_slot_id);


-- =============================================================================
-- Row Level Security
-- (select auth.uid()) zamiast auth.uid() — Postgres liczy wartość raz na
-- zapytanie, a nie dla każdego wiersza (zalecenie Supabase).
-- =============================================================================

alter table public.profiles      enable row level security;
alter table public.monitors      enable row level security;
alter table public.found_slots   enable row level security;
alter table public.notifications enable row level security;

-- Uprawnienia nadajemy jawnie (nie polegamy na domyślnych grantach projektu).
-- Niezalogowani (anon) nie mają dostępu do żadnej tabeli.
revoke all on public.profiles, public.monitors, public.found_slots, public.notifications
  from anon, authenticated;
grant all on public.profiles, public.monitors, public.found_slots, public.notifications
  to service_role;

-- profiles ---------------------------------------------------------------------
-- E-mail w profilu jest kopią z auth.users — użytkownik zmienia tylko imię i zgodę na e-maile.
grant select on public.profiles to authenticated;
grant update (full_name, email_notifications) on public.profiles to authenticated;

create policy "Użytkownik czyta własny profil"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Użytkownik edytuje własny profil"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- monitors ---------------------------------------------------------------------
-- last_checked_at ustawia tylko worker, więc nie ma go na liście kolumn do edycji.
grant select, insert, delete on public.monitors to authenticated;
grant update (
  name, organization_ids, category, exam_type, date_from, date_to,
  preferred_weekdays, preferred_hours_from, preferred_hours_to, is_active
) on public.monitors to authenticated;

create policy "Użytkownik czyta własne obserwacje"
  on public.monitors for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Użytkownik tworzy własne obserwacje"
  on public.monitors for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Użytkownik edytuje własne obserwacje"
  on public.monitors for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Użytkownik usuwa własne obserwacje"
  on public.monitors for delete to authenticated
  using ((select auth.uid()) = user_id);

-- found_slots ------------------------------------------------------------------
-- Zapis tylko przez serwer (service_role); użytkownik czyta i może czyścić historię.
grant select, delete on public.found_slots to authenticated;

create policy "Użytkownik czyta własne znalezione terminy"
  on public.found_slots for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Użytkownik usuwa własne znalezione terminy"
  on public.found_slots for delete to authenticated
  using ((select auth.uid()) = user_id);

-- notifications ----------------------------------------------------------------
-- Jedyna kolumna, którą użytkownik może zmienić: is_read
grant select, delete on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

create policy "Użytkownik czyta własne powiadomienia"
  on public.notifications for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Użytkownik oznacza własne powiadomienia jako przeczytane"
  on public.notifications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Użytkownik usuwa własne powiadomienia"
  on public.notifications for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Funkcje triggerów z security definer nie mogą być wywoływane przez API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_email_change() from public, anon, authenticated;
