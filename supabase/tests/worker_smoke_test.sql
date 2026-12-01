-- Test zachowań używanych przez worker i ustawienia (uruchamiaj lokalnie po migracji).
\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users (id, email, raw_user_meta_data) values
 ('cccccccc-0000-0000-0000-000000000003','cela@test.pl','{"full_name":"Cela"}');

-- Użytkownik może wyłączyć e-maile, ale nie zmienić adresu
set role authenticated;
select set_config('request.jwt.claims','{"sub":"cccccccc-0000-0000-0000-000000000003"}',false) \g /dev/null
update public.profiles set email_notifications = false returning 'zgoda na e-maile zmieniona' as test, email_notifications;
insert into public.monitors (name, organization_ids, category, exam_type, date_from, date_to)
 values ('Kraków B', '{18}', 'B', 'both', current_date, current_date + 30);
reset role;

-- Sprawdzenie przez workera nie zmienia updated_at, edycja użytkownika — tak
select updated_at as before_ts from public.monitors where name='Kraków B' \gset
select pg_sleep(0.05);
set role service_role;
update public.monitors set last_checked_at = now() where name='Kraków B';
reset role;
select 'updated_at po sprawdzeniu bez zmian' as test, updated_at = :'before_ts'::timestamptz as ok from public.monitors where name='Kraków B';
set role authenticated;
update public.monitors set name = 'Kraków B (edyt.)' where name='Kraków B';
reset role;
select 'updated_at po edycji zmieniony' as test, updated_at > :'before_ts'::timestamptz as ok from public.monitors;

-- Upsert bez duplikatów (to samo SQL, które generuje supabase-js dla ignoreDuplicates)
set role service_role;
with ins as (
  insert into public.found_slots (monitor_id, user_id, organization_id, organization_name, exam_type, exam_datetime, category)
  select id, user_id, 18, 'MORD Kraków', t, current_date + 5 + time '09:40', 'B'
  from public.monitors, unnest(array['theory','practice']) t
  on conflict (monitor_id, organization_id, exam_type, exam_datetime) do nothing
  returning id)
select 'pierwszy przebieg: nowe terminy (2)' as test, count(*) from ins;
with ins as (
  insert into public.found_slots (monitor_id, user_id, organization_id, organization_name, exam_type, exam_datetime, category)
  select id, user_id, 18, 'MORD Kraków', t, current_date + 5 + time '09:40', 'B'
  from public.monitors, unnest(array['theory','practice']) t
  on conflict (monitor_id, organization_id, exam_type, exam_datetime) do nothing
  returning id)
select 'drugi przebieg: nowe terminy (0)' as test, count(*) from ins;
reset role;

-- Usunięcie obserwacji kasuje jej terminy i powiadomienia
set role service_role;
insert into public.notifications (user_id, found_slot_id, type, title, message)
 select user_id, id, 'in_app', 't', 'm' from public.found_slots;
reset role;
set role authenticated;
delete from public.monitors returning 'usunięto obserwację' as test;
reset role;
select 'po usunięciu: terminy/powiadomienia (0/0)' as test,
  (select count(*) from public.found_slots), (select count(*) from public.notifications);
