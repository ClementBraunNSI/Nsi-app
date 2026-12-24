-- Notes et copies : ce que l'élève retrouve sur sa page « Mes notes et ma progression ».
--
-- 1. Interros et DS papier : une note, un commentaire et la copie scannée, rattachés à une date annoncée
--    (class_assessments). Rien n'est visible avant que l'enseignant publie les notes de la date (grades_at).
-- 2. Évaluations faites sur le site : l'enseignant peut ouvrir la correction de chaque exercice (correction_at).
--
-- Élève : seulement ses propres lignes, par copies_mine() ; la table elle-même lui est fermée. La moyenne de sa
-- classe n'apparaît qu'à partir de 5 copies notées, comme dans eval_my_result. Enseignant et admin : accès complet.
-- Visiteur sans compte : rien.
--
-- Dépend de private.is_elevated(), public.class_assessments (20261106), public.ds_corrections (20261125) et
-- public.evaluations (20261030). Cas de contrôle : supabase/controles/notes_copies.sql.

-- ---------- Réglages d'une date : barème, publication, correction associée ----------
alter table public.class_assessments
  add column if not exists max_points numeric(5, 2) not null default 20 check (max_points between 1 and 100),
  add column if not exists grades_at timestamptz,
  add column if not exists correction_id uuid references public.ds_corrections (id) on delete set null;

create index if not exists class_assessments_correction_idx on public.class_assessments (correction_id);

-- ---------- Copies ----------
create table if not exists public.student_copies (
  id uuid primary key default gen_random_uuid(),
  -- « restrict » : une date qui porte des notes ne se supprime pas par erreur.
  assessment_id uuid not null references public.class_assessments (id) on delete restrict,
  student_id uuid not null references auth.users (id) on delete cascade,
  -- Points obtenus, sur le barème de la date. null : pas encore noté, ou absent.
  points numeric(5, 2) check (points is null or points between 0 and 100),
  absent boolean not null default false,
  comment text not null default '' check (char_length(comment) <= 1000),
  -- Copie scannée, dans le bucket privé student-copies : <id élève>/<uuid>.<pdf|png|jpg|webp>.
  file_path text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id, student_id),
  check (not absent or points is null),
  -- Le fichier est toujours dans le dossier de l'élève de la ligne.
  check (
    file_path is null
    or (file_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|png|jpg|webp)$' and split_part(file_path, '/', 1) = student_id::text)
  )
);

create index if not exists student_copies_student_idx on public.student_copies (student_id);
create index if not exists student_copies_created_by_idx on public.student_copies (created_by);
create unique index if not exists student_copies_file_idx on public.student_copies (file_path) where file_path is not null;

alter table public.student_copies enable row level security;
-- Les droits par défaut du projet ouvrent toute nouvelle table : ils sont repris à zéro.
revoke all on public.student_copies from public, anon, authenticated;
grant select, insert, update, delete on public.student_copies to authenticated;

drop policy if exists student_copies_elevated on public.student_copies;
create policy student_copies_elevated on public.student_copies for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));

-- Notes et copies de l'élève connecté, une fois publiées. La moyenne est ramenée sur 20.
create or replace function public.copies_mine()
returns table (
  id uuid,
  kind text,
  title text,
  day date,
  chapters text,
  points numeric,
  max_points numeric,
  absent boolean,
  comment text,
  file_path text,
  correction_id uuid,
  class_count integer,
  class_mean numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id, a.kind, a.title, a.day, a.chapters, c.points, a.max_points, c.absent, c.comment, c.file_path,
    -- Correction : seulement si l'élève peut déjà la lire sur la page des corrections.
    (select d.id from public.ds_corrections d
      where d.id = a.correction_id and d.visible_at <= now() and nullif(trim(me.classe), '') = any (d.classes)),
    stats.total::integer,
    case when stats.total >= 5 then stats.mean end
  from public.student_copies c
  join public.class_assessments a on a.id = c.assessment_id
  join public.profiles me on me.id = c.student_id
  cross join lateral (
    select count(*) as total, round(avg(o.points / a.max_points * 20), 2) as mean
    from public.student_copies o
    join public.profiles p on p.id = o.student_id
    where o.assessment_id = a.id and o.points is not null and p.classe is not distinct from me.classe
  ) stats
  where c.student_id = (select auth.uid())
    and a.grades_at <= now()
  order by a.day desc;
$$;

revoke all on function public.copies_mine() from public, anon;
grant execute on function public.copies_mine() to authenticated;

-- ---------- Fichiers : bucket privé, 10 Mo au plus ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-copies', 'student-copies', false, 10485760, array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Le fichier est-il la copie publiée de l'élève connecté ?
create or replace function private.is_my_published_copy(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.student_copies c
    join public.class_assessments a on a.id = c.assessment_id
    where c.file_path = p_name and c.student_id = (select auth.uid()) and a.grades_at <= now()
  );
$$;

revoke all on function private.is_my_published_copy(text) from public, anon;
grant execute on function private.is_my_published_copy(text) to authenticated;

drop policy if exists student_copies_files_select on storage.objects;
create policy student_copies_files_select on storage.objects for select to authenticated using (
  bucket_id = 'student-copies' and ((select private.is_elevated()) or private.is_my_published_copy(name))
);

drop policy if exists student_copies_files_insert on storage.objects;
create policy student_copies_files_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'student-copies'
  and (select private.is_elevated())
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|png|jpg|webp)$'
  and exists (select 1 from public.profiles p where p.id::text = (storage.foldername(name))[1] and p.role = 'student')
);

drop policy if exists student_copies_files_delete on storage.objects;
create policy student_copies_files_delete on storage.objects for delete to authenticated using (
  bucket_id = 'student-copies' and (select private.is_elevated())
);

-- ---------- Évaluations du site : correction ouverte par l'enseignant ----------
alter table public.evaluations add column if not exists correction_at timestamptz;

-- Correction des exercices du sujet de l'élève : évaluation fermée, copie rendue, correction ouverte. Jamais les tests.
create or replace function public.eval_my_correction(p_evaluation uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_agg(jsonb_build_object('id', g.item ->> 'id', 'correction', g.item ->> 'correction'))
      from public.evaluations e
      join public.evaluation_attempts t on t.evaluation_id = e.id and t.user_id = (select auth.uid()) and t.status = 'rendue'
      join public.evaluation_subjects s on s.id = t.subject_id
      cross join lateral jsonb_array_elements(s.grading) as g (item)
      where e.id = p_evaluation and e.status = 'fermee' and e.correction_at <= now()
        and coalesce(g.item ->> 'correction', '') <> ''
    ),
    '[]'::jsonb
  );
$$;

revoke all on function public.eval_my_correction(uuid) from public, anon;
grant execute on function public.eval_my_correction(uuid) to authenticated;
