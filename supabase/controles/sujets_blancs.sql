-- Contrôle de 20261223_sujets_blancs.sql sur une base PostgreSQL VIDE (jamais en production) :
--   createdb essai && psql -v ON_ERROR_STOP=1 -d essai -f supabase/controles/sujets_blancs.sql
-- Le début recrée le strict nécessaire de Supabase (rôles, auth.uid(), profils), puis la migration est jouée deux fois
-- (elle doit pouvoir être rejouée) et chaque cas arrête le script s'il ne donne pas le résultat attendu.
-- Personnes et textes fictifs.

\set ON_ERROR_STOP on

do $$ begin
  if to_regclass('public.profiles') is not null then
    raise exception 'Base non vide : ce contrôle est réservé à une base d''essai.';
  end if;
end $$;

-- ---------- Le strict nécessaire de Supabase ----------
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create schema private;
grant usage on schema public, auth to anon, authenticated;
grant usage on schema private to authenticated;
-- Comme en production : toute nouvelle table est ouverte par défaut, la migration doit refermer.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
create table public.profiles (id uuid primary key references auth.users (id), role text not null, classe text);
alter table public.profiles enable row level security;
create table public.class_assessments (
  id uuid primary key default gen_random_uuid(),
  classes text[] not null,
  kind text not null,
  title text not null default '',
  day date not null,
  at_time time,
  chapters text not null default '',
  course_ids text[] not null default '{}'
);
alter table public.class_assessments enable row level security;
create function private.is_elevated() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'enseignant'));
$$;
create function private.student_classe() returns text language sql stable security definer set search_path = '' as $$
  select nullif(trim(p.classe), '') from public.profiles p where p.id = (select auth.uid()) and p.role = 'student';
$$;

\ir ../migrations/20261223_sujets_blancs.sql
\ir ../migrations/20261223_sujets_blancs.sql

-- ---------- Données fictives ----------
insert into auth.users select ('00000000-0000-4000-8000-00000000000' || n)::uuid from generate_series(1, 5) n;
insert into public.profiles values
  ('00000000-0000-4000-8000-000000000001', 'student', 'A'),
  ('00000000-0000-4000-8000-000000000002', 'student', 'B'),
  ('00000000-0000-4000-8000-000000000003', 'enseignant', null),
  ('00000000-0000-4000-8000-000000000004', 'student', null),
  ('00000000-0000-4000-8000-000000000005', 'invite', 'A');
insert into public.class_assessments (id, classes, kind, day) values
  ('10000000-0000-4000-8000-000000000001', '{A}', 'ds', current_date + 7),
  ('10000000-0000-4000-8000-000000000002', '{B}', 'ds', current_date + 7),
  -- Même nom de classe, mais il y a plus d'un an.
  ('10000000-0000-4000-8000-000000000003', '{A}', 'ds', current_date - 400);
insert into public.mock_subjects (id, title, subject_md) values
  ('20000000-0000-4000-8000-000000000001', 'Correction plus tard', 'texte 1'),
  ('20000000-0000-4000-8000-000000000002', 'Correction ouverte', 'texte 2'),
  ('20000000-0000-4000-8000-000000000003', 'Correction fermée', 'texte 3'),
  ('20000000-0000-4000-8000-000000000004', 'Sans date', 'texte 4'),
  ('20000000-0000-4000-8000-000000000005', 'Année passée', 'texte 5');
insert into public.mock_subject_corrections (subject_id, correction_md)
  select id, 'corrigé de ' || title from public.mock_subjects;
insert into public.assessment_mock_subjects (assessment_id, subject_id, correction_at) values
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', now() + interval '1 hour'),
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', now() - interval '1 minute'),
  ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', null),
  -- La correction 1 est déjà ouverte pour la classe B : la classe A ne doit pas en profiter.
  ('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', now() - interval '1 minute'),
  ('10000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000005', now() - interval '1 year');

-- ---------- Cas ----------
create function public.essai(p_cas text, p_obtenu text, p_attendu text) returns void language plpgsql as $$
begin
  if p_obtenu is distinct from p_attendu then
    raise exception 'ÉCHEC, % : obtenu %, attendu %', p_cas, coalesce(p_obtenu, 'null'), coalesce(p_attendu, 'null');
  end if;
  raise notice 'ok, %', p_cas;
end $$;
-- Dernier chiffre des sujets, puis des corrections, visibles par le compte courant.
create function public.essai_vu() returns text language sql stable as $$
  select coalesce((select string_agg(right(id::text, 1), '' order by id) from public.mock_subjects), '') || '|' ||
         coalesce((select string_agg(right(subject_id::text, 1), '' order by subject_id) from public.mock_subject_corrections), '');
$$;

set role authenticated;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', false);
select public.essai('élève de la classe : ses trois sujets, une seule correction', public.essai_vu(), '123|2');
select public.essai('élève : aucune lecture directe des associations', (select count(*)::text from public.assessment_mock_subjects), '0');
select public.essai('élève : la liste donne trois lignes sans texte',
  (select jsonb_array_length(m)::text || (m::text ~ 'texte|corrigé')::text from (select public.mock_subjects_mine() m) x), '3false');
do $$ begin
  insert into public.mock_subjects (title, subject_md) values ('pirate', 'x');
  raise exception 'ÉCHEC, élève : écriture acceptée';
exception when insufficient_privilege then raise notice 'ok, élève : écriture refusée';
end $$;
with essai as (update public.assessment_mock_subjects set correction_at = now() returning 1)
  select public.essai('élève : ouvrir une correction ne change rien', (select count(*)::text from essai), '0');
with essai as (delete from public.mock_subjects returning 1)
  select public.essai('élève : aucune suppression', (select count(*)::text from essai), '0');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', false);
select public.essai('élève de l''autre classe : seulement le sujet de sa date, correction ouverte', public.essai_vu(), '1|1');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000004', false);
select public.essai('élève sans classe : rien', public.essai_vu() || public.mock_subjects_mine()::text, '|[]');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000005', false);
select public.essai('invité : rien', public.essai_vu() || public.mock_subjects_mine()::text, '|[]');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', false);
select public.essai('enseignant : tout', public.essai_vu(), '12345|12345');
with essai as (update public.assessment_mock_subjects set correction_at = now() - interval '1 second'
    where subject_id = '20000000-0000-4000-8000-000000000003' returning 1)
  select public.essai('enseignant : ouvre une correction', (select count(*)::text from essai), '1');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', false);
select public.essai('élève : la correction ouverte devient lisible', public.essai_vu(), '123|23');

reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$
declare v_table text;
begin
  foreach v_table in array array['mock_subjects', 'mock_subject_corrections', 'assessment_mock_subjects'] loop
    begin
      execute format('select 1 from public.%I limit 1', v_table);
      raise exception 'ÉCHEC, anonyme : % lisible', v_table;
    exception when insufficient_privilege then raise notice 'ok, anonyme : % refusée', v_table;
    end;
  end loop;
  begin
    perform public.mock_subjects_mine();
    raise exception 'ÉCHEC, anonyme : mock_subjects_mine() appelable';
  exception when insufficient_privilege then raise notice 'ok, anonyme : mock_subjects_mine() refusée';
  end;
end $$;
reset role;

delete from public.class_assessments where id = '10000000-0000-4000-8000-000000000001';
select public.essai('date supprimée : ses associations partent, les sujets restent',
  (select count(*)::text from public.assessment_mock_subjects) || (select count(*)::text from public.mock_subjects), '25');

\echo 'Tous les cas sont conformes.'
