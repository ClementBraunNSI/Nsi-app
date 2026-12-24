-- Sujets blancs : sujets d'entraînement (sujet et correction en Markdown) associés aux interros et DS annoncés
-- (class_assessments). Les textes sont déposés depuis le panel admin : ils ne vivent qu'en base, jamais dans le dépôt.
--
-- Un sujet est réutilisable : il peut être associé à plusieurs dates. L'ouverture de la correction est réglée
-- par date, pas par sujet : deux classes qui passent l'épreuve à deux moments n'ont pas la correction en même temps.
--
-- Élève : lecture seule des sujets associés à une date de sa classe, dans l'année scolaire en cours (une date de
-- l'an dernier ne donne rien à la nouvelle classe du même nom). La correction est dans une table à part : sa ligne
-- reste invisible tant que l'heure n'est pas passée, même pour une requête directe à l'API.
-- Enseignant et admin : accès complet. Visiteur sans compte : rien.
--
-- Dépend de private.is_elevated(), private.student_classe() (20261125_corrections_ds.sql) et
-- public.class_assessments (20261106_infos_classe.sql). Cas de contrôle : supabase/controles/sujets_blancs.sql.

create table if not exists public.mock_subjects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  -- Année ou origine, facultative (ex. « DS de décembre 2025 »).
  origin text not null default '' check (char_length(origin) <= 120),
  subject_md text not null check (char_length(subject_md) between 1 and 200000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Correction à part : une politique de lecture porte sur une ligne entière, pas sur une colonne.
create table if not exists public.mock_subject_corrections (
  subject_id uuid primary key references public.mock_subjects (id) on delete cascade,
  correction_md text not null check (char_length(correction_md) between 1 and 200000),
  updated_at timestamptz not null default now()
);

create table if not exists public.assessment_mock_subjects (
  assessment_id uuid not null references public.class_assessments (id) on delete cascade,
  subject_id uuid not null references public.mock_subjects (id) on delete cascade,
  position integer not null default 0,
  -- Ouverture de la correction aux élèves de cette date. null : correction fermée.
  correction_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (assessment_id, subject_id)
);

create index if not exists assessment_mock_subjects_subject_idx on public.assessment_mock_subjects (subject_id);
create index if not exists mock_subjects_created_by_idx on public.mock_subjects (created_by);

alter table public.mock_subjects enable row level security;
alter table public.mock_subject_corrections enable row level security;
alter table public.assessment_mock_subjects enable row level security;

-- Les droits par défaut du projet ouvrent toute nouvelle table à anon et authenticated : ils sont repris à zéro.
revoke all on public.mock_subjects, public.mock_subject_corrections, public.assessment_mock_subjects from public, anon, authenticated;
grant select, insert, update, delete on public.mock_subjects, public.mock_subject_corrections, public.assessment_mock_subjects to authenticated;

-- Premier jour de l'année scolaire en cours : 1er août, heure de Paris.
create or replace function private.school_year_start()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (date_trunc('year', (now() at time zone 'Europe/Paris') - interval '7 months') + interval '7 months')::date;
$$;

-- Sujets que l'élève connecté peut lire. p_released : seulement ceux dont la correction est ouverte.
-- Vide pour tout autre compte. security definer : class_assessments n'est pas lisible par les élèves.
create or replace function private.my_mock_subject_ids(p_released boolean)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select l.subject_id
  from public.assessment_mock_subjects l
  join public.class_assessments a on a.id = l.assessment_id
  where (select private.student_classe()) = any (a.classes)
    and a.day >= private.school_year_start()
    and (p_released is false or l.correction_at <= now());
$$;

revoke all on function private.school_year_start() from public, anon, authenticated;
revoke all on function private.my_mock_subject_ids(boolean) from public, anon;
grant execute on function private.my_mock_subject_ids(boolean) to authenticated;

drop policy if exists mock_subjects_elevated on public.mock_subjects;
create policy mock_subjects_elevated on public.mock_subjects for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));

drop policy if exists mock_subjects_student_read on public.mock_subjects;
create policy mock_subjects_student_read on public.mock_subjects for select to authenticated
  using (id in (select private.my_mock_subject_ids(false)));

drop policy if exists mock_subject_corrections_elevated on public.mock_subject_corrections;
create policy mock_subject_corrections_elevated on public.mock_subject_corrections for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));

drop policy if exists mock_subject_corrections_student_read on public.mock_subject_corrections;
create policy mock_subject_corrections_student_read on public.mock_subject_corrections for select to authenticated
  using (subject_id in (select private.my_mock_subject_ids(true)));

-- Les associations restent réservées à l'enseignant : l'élève passe par mock_subjects_mine().
drop policy if exists assessment_mock_subjects_elevated on public.assessment_mock_subjects;
create policy assessment_mock_subjects_elevated on public.assessment_mock_subjects for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));

-- Sujets blancs de l'élève connecté, une ligne par date et par sujet, sans aucun texte de sujet ni de correction.
create or replace function public.mock_subjects_mine()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'assessmentId', a.id,
      'kind', a.kind,
      'assessmentTitle', a.title,
      'day', a.day,
      'time', to_char(a.at_time, 'HH24:MI'),
      'subjectId', s.id,
      'title', s.title,
      'origin', s.origin,
      'hasCorrection', c.subject_id is not null,
      'correctionAt', l.correction_at
    ) order by a.day, a.at_time nulls first, l.position, s.title), '[]'::jsonb)
  from public.assessment_mock_subjects l
  join public.class_assessments a on a.id = l.assessment_id
  join public.mock_subjects s on s.id = l.subject_id
  left join public.mock_subject_corrections c on c.subject_id = s.id
  where (select private.student_classe()) = any (a.classes)
    and a.day >= private.school_year_start();
$$;

revoke all on function public.mock_subjects_mine() from public, anon;
grant execute on function public.mock_subjects_mine() to authenticated;
