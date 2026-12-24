-- Contrôle de 20261224_notes_copies.sql, sans rien laisser derrière lui : tout se passe dans une transaction annulée.
-- À jouer après la migration, ou avec elle dans la même transaction. Personnes, notes et fichiers fictifs, créés ici.
-- Chaque cas arrête le script s'il ne donne pas le résultat attendu ; « CONTRÔLE RÉUSSI » s'affiche à la fin.
--
--   begin;
--   \ir ../migrations/20261224_notes_copies.sql   (si elle n'est pas encore passée)
--   \ir notes_copies.sql
--   rollback;

create temporary table essai (nom text primary key, id uuid not null default gen_random_uuid()) on commit drop;
insert into essai (nom) values ('e1'), ('e2'), ('e3'), ('e4'), ('e5'), ('autre'), ('prof'), ('publiee'), ('cachee'), ('corr'), ('corr_plus_tard');
grant select on essai to authenticated;

insert into auth.users (id, email) select id, nom || '-essai@exemple.invalid' from essai where nom in ('e1', 'e2', 'e3', 'e4', 'e5', 'autre', 'prof');
insert into public.profiles (id, full_name, role, classe)
  select id, 'Essai ' || nom, case when nom = 'prof' then 'enseignant' else 'student' end, case when nom = 'prof' then null when nom = 'autre' then 'ESSAI-B' else 'ESSAI-A' end
  from essai where nom in ('e1', 'e2', 'e3', 'e4', 'e5', 'autre', 'prof')
  on conflict (id) do update set role = excluded.role, classe = excluded.classe;

insert into public.ds_corrections (id, title, classes, visible_at)
  select id, 'Essai', array['ESSAI-A'], case when nom = 'corr' then now() - interval '1 day' else now() + interval '1 day' end from essai where nom in ('corr', 'corr_plus_tard');
insert into public.class_assessments (id, classes, kind, title, day, max_points, grades_at, correction_id)
  select id, array['ESSAI-A', 'ESSAI-B'], 'ds', nom, current_date - 3, 10, case when nom = 'publiee' then now() - interval '1 minute' end,
    (select id from essai where nom = 'corr') from essai where nom in ('publiee', 'cachee');
insert into public.student_copies (assessment_id, student_id, points, file_path)
  select d.id, e.id, 4 + row_number() over (partition by d.id order by e.nom), e.id || '/' || gen_random_uuid() || '.pdf'
  from essai d cross join essai e where d.nom in ('publiee', 'cachee') and e.nom in ('e1', 'e2', 'e3', 'e4', 'autre');

create function pg_temp.verifie(ok boolean, cas text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'ÉCHEC : %', cas; end if; end $$;
create function pg_temp.devient(qui text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from essai where nom = qui), 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', (select id::text from essai where nom = qui), true);
end $$;

set local role authenticated;

-- L'élève : sa copie publiée, et rien d'autre.
select pg_temp.devient('e1');
select pg_temp.verifie((select count(*) from public.copies_mine()) = 1, 'une seule copie, celle de la date publiée');
select pg_temp.verifie((select points = 5 and max_points = 10 from public.copies_mine()), 'sa note et le barème');
select pg_temp.verifie((select class_count = 4 and class_mean is null from public.copies_mine()), 'pas de moyenne en dessous de 5 copies de sa classe');
select pg_temp.verifie((select correction_id is not null from public.copies_mine()), 'correction déjà visible');
select pg_temp.verifie((select count(*) from public.student_copies) = 0, 'table fermée aux élèves');
select pg_temp.verifie(private.is_my_published_copy((select file_path from public.copies_mine())), 'son fichier publié');

-- Un élève n'écrit rien.
do $$ begin
  insert into public.student_copies (assessment_id, student_id, points) values ((select id from essai where nom = 'publiee'), (select id from essai where nom = 'e5'), 10);
  raise exception 'ÉCHEC : un élève a écrit une note';
exception when insufficient_privilege then null; end $$;
do $$ declare n integer; begin
  update public.student_copies set points = 10; get diagnostics n = row_count;
  perform pg_temp.verifie(n = 0, 'aucune note modifiée par un élève');
end $$;

-- Une autre classe : pas la correction qui ne la vise pas.
select pg_temp.devient('autre');
select pg_temp.verifie((select count(*) = 1 and bool_and(correction_id is null) from public.copies_mine()), 'autre classe : sa copie, sans la correction');

-- Sans copie : liste vide.
select pg_temp.devient('e5');
select pg_temp.verifie((select count(*) from public.copies_mine()) = 0, 'aucune copie');

-- L'enseignant : tout, et la cinquième copie fait apparaître la moyenne (5, 6, 7, 8 et 9 sur 10, soit 14 sur 20).
select pg_temp.devient('prof');
select pg_temp.verifie((select count(*) from public.student_copies c join essai on essai.id = c.assessment_id) = 10, 'enseignant : toutes les copies');
insert into public.student_copies (assessment_id, student_id, points) values ((select id from essai where nom = 'publiee'), (select id from essai where nom = 'e5'), 9);
update public.class_assessments set correction_id = (select id from essai where nom = 'corr_plus_tard') where id = (select id from essai where nom = 'publiee');
do $$ begin
  delete from public.class_assessments where id = (select id from essai where nom = 'publiee');
  raise exception 'ÉCHEC : une date notée a été supprimée';
exception when foreign_key_violation then null; end $$;
do $$ begin
  update public.student_copies set file_path = (select id from essai where nom = 'e2') || '/' || gen_random_uuid() || '.pdf' where student_id = (select id from essai where nom = 'e1');
  raise exception 'ÉCHEC : fichier rangé chez un autre élève';
exception when check_violation then null; end $$;

select pg_temp.devient('e2');
select pg_temp.verifie((select class_count = 5 from public.copies_mine()), 'cinq copies dans sa classe');
select pg_temp.verifie((select class_mean is not null from public.copies_mine()), 'moyenne à partir de 5 copies');
select pg_temp.verifie((select correction_id is null from public.copies_mine()), 'correction pas encore visible');
select pg_temp.verifie(public.eval_my_correction(gen_random_uuid()) = '[]'::jsonb, 'évaluation inconnue : aucune correction');

-- Visiteur sans compte : ni table, ni fonction.
reset role;
select pg_temp.verifie(not has_table_privilege('anon', 'public.student_copies', 'select'), 'anon : table fermée');
select pg_temp.verifie(not has_function_privilege('anon', 'public.copies_mine()', 'execute'), 'anon : copies_mine fermée');
select pg_temp.verifie(not has_function_privilege('anon', 'public.eval_my_correction(uuid)', 'execute'), 'anon : eval_my_correction fermée');
select pg_temp.verifie((select not public from storage.buckets where id = 'student-copies'), 'fichiers : dossier privé');
select 'CONTRÔLE RÉUSSI' as resultat;
