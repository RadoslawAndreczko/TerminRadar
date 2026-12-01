-- Test izolacji RLS: dwóch użytkowników, próby odczytu/zapisu cudzych danych.
-- Uruchamiaj TYLKO lokalnie po _supabase_stub.sql i migracji. NIE w projekcie Supabase.
\set ON_ERROR_STOP 0
\pset footer off
-- Rejestracja dwóch użytkowników (trigger powinien utworzyć profile)
insert into auth.users (id, email, raw_user_meta_data) values
 ('aaaaaaaa-0000-0000-0000-000000000001','ala@test.pl','{"full_name":"Ala Kowalska"}'),
 ('bbbbbbbb-0000-0000-0000-000000000002','bartek@test.pl','{}');
select 'profile po rejestracji' as test, email, full_name from public.profiles order by email;

-- === Jako Ala ===
set role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-0000-0000-000000000001"}',false);
insert into public.monitors (name, organization_ids, category, exam_type, date_from, date_to, preferred_weekdays)
 values ('Warszawa B', '{1,2}', 'B', 'practice', '2026-12-01','2027-01-31','{1,2,3}');
select 'Ala widzi swoje monitory' as test, count(*) from public.monitors;
-- próba utworzenia obserwacji na Bartka
insert into public.monitors (user_id, name, organization_ids, category, exam_type, date_from, date_to)
 values ('bbbbbbbb-0000-0000-0000-000000000002','hack','{1}','B','theory','2026-12-01','2026-12-31');
-- próba wstawienia found_slot (tylko serwer może)
insert into public.found_slots (monitor_id,user_id,organization_id,organization_name,exam_type,exam_datetime,category)
 select id, user_id, 1, 'WORD', 'practice', now(), 'B' from public.monitors limit 1;
-- próba zmiany e-maila w profilu (tylko full_name dozwolone)
update public.profiles set email='x@x.pl';
update public.profiles set full_name='Alicja Kowalska';
-- błędne dane: zakres dat odwrotnie, zła kategoria, godziny bez pary
insert into public.monitors (name, organization_ids, category, exam_type, date_from, date_to) values ('zle daty','{1}','B','theory','2027-01-01','2026-12-01');
insert into public.monitors (name, organization_ids, category, exam_type, date_from, date_to) values ('zla kat','{1}','Z','theory','2026-12-01','2026-12-02');
insert into public.monitors (name, organization_ids, category, exam_type, date_from, date_to, preferred_hours_from) values ('godz','{1}','B','theory','2026-12-01','2026-12-02','08:00');
insert into public.monitors (name, organization_ids, category, exam_type, date_from, date_to, preferred_weekdays) values ('dzien 8','{1}','B','theory','2026-12-01','2026-12-02','{8}');
reset role;

-- === Serwer (service_role) zapisuje znaleziony termin + powiadomienie dla Ali ===
set role service_role;
insert into public.found_slots (monitor_id,user_id,organization_id,organization_name,exam_type,exam_datetime,category)
 select id, user_id, 1, 'WORD Warszawa', 'practice', '2026-12-10 09:40+01', 'B' from public.monitors where name='Warszawa B';
-- duplikat tego samego terminu → odrzucony przez unique
insert into public.found_slots (monitor_id,user_id,organization_id,organization_name,exam_type,exam_datetime,category)
 select id, user_id, 1, 'WORD Warszawa', 'practice', '2026-12-10 09:40+01', 'B' from public.monitors where name='Warszawa B'
 on conflict do nothing;
insert into public.notifications (user_id, found_slot_id, type, title, message)
 select user_id, id, 'in_app', 'Nowy termin', 'Praktyka B, 10.12 9:40' from public.found_slots;
reset role;

-- === Jako Bartek ===
set role authenticated;
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-0000-0000-0000-000000000002"}',false);
select 'Bartek widzi monitory (oczekiwane 0)' as test, count(*) from public.monitors;
select 'Bartek widzi found_slots (0)' as test, count(*) from public.found_slots;
select 'Bartek widzi powiadomienia (0)' as test, count(*) from public.notifications;
select 'Bartek widzi profile (1 = swój)' as test, count(*) from public.profiles;
update public.monitors set name='przejęte' returning 'BŁĄD: Bartek zmienił cudzy monitor';
delete from public.monitors returning 'BŁĄD: Bartek usunął cudzy monitor';
reset role;

-- === Znów Ala ===
set role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-0000-0000-000000000001"}',false);
select 'Ala: found_slots (1)' as test, count(*) from public.found_slots;
update public.notifications set is_read = true returning 'Ala oznaczyła jako przeczytane' as test;
update public.notifications set title='zmieniony';
update public.monitors set last_checked_at = now();
update public.monitors set is_active = false returning 'Ala wstrzymała obserwację' as test, name, is_active, updated_at > created_at as updated_at_dziala;
select 'profil Ali' as test, email, full_name from public.profiles;
reset role;

-- === Niezalogowany (anon) ===
set role anon;
select count(*) from public.monitors;
reset role;

-- Usunięcie konta kaskadowo czyści dane
delete from auth.users where email='ala@test.pl';
select 'po usunięciu Ali: monitors/slots/notif' as test,
  (select count(*) from public.monitors), (select count(*) from public.found_slots), (select count(*) from public.notifications), (select count(*) from public.profiles) as profiles;
