-- New Year Advent of Code : un problème par jour du 1er au 31 décembre, en version Première et Terminale.
-- Chaque élève connecté choisit librement sa version (un élève de Première peut faire la Terminale et inversement).
-- Le dépôt est public : énoncés, générateur de données et corrections restent en base, lisibles par l'enseignant
-- seulement. L'élève reçoit l'énoncé d'un jour à son ouverture (7 h, heure de Paris) ; ses données personnelles
-- et la vérification de sa réponse passent par le serveur (clé de service), jamais la réponse attendue.

create table if not exists public.nyaoc_editions (
  id uuid primary key default gen_random_uuid(),
  -- Année du mois de décembre de l'édition : le jour N ouvre le N décembre de cette année.
  year integer not null unique check (year between 2024 and 2100),
  title text not null check (char_length(title) between 1 and 200),
  -- Présentation de chaque version (règles, outils fournis) : { premiere: markdown, terminale: markdown }.
  intro jsonb not null default '{}'::jsonb,
  -- Réservé au serveur : sources Python { corrections_premiere, corrections_terminale, generer_donnees }.
  engine jsonb not null,
  opens_hour integer not null default 7 check (opens_hour between 0 and 23),
  created_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.nyaoc_days (
  edition_id uuid not null references public.nyaoc_editions (id) on delete cascade,
  day integer not null check (day between 1 and 31),
  niveau text not null check (niveau in ('premiere', 'terminale')),
  title text not null check (char_length(title) between 1 and 200),
  statement text not null check (char_length(statement) <= 60000),
  primary key (edition_id, day, niveau)
);

-- Graine de l'élève : tirée à sa première demande de données, la même pour les deux versions.
create table if not exists public.nyaoc_players (
  edition_id uuid not null references public.nyaoc_editions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  seed integer not null check (seed between 100000 and 999999),
  created_at timestamptz not null default now(),
  primary key (edition_id, user_id)
);

-- Données d'un élève pour un jour et une version, avec la réponse attendue (jamais envoyée à l'élève).
create table if not exists public.nyaoc_inputs (
  edition_id uuid not null references public.nyaoc_editions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  niveau text not null check (niveau in ('premiere', 'terminale')),
  day integer not null check (day between 1 and 31),
  data text not null check (char_length(data) <= 400000),
  expected text not null check (char_length(expected) <= 500),
  attempts integer not null default 0,
  last_wrong_at timestamptz,
  solved_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (edition_id, user_id, niveau, day)
);

create index if not exists nyaoc_inputs_user_idx on public.nyaoc_inputs (user_id);
create index if not exists nyaoc_inputs_solved_idx on public.nyaoc_inputs (edition_id, niveau, day) where solved_at is not null;

alter table public.nyaoc_editions enable row level security;
alter table public.nyaoc_days enable row level security;
alter table public.nyaoc_players enable row level security;
alter table public.nyaoc_inputs enable row level security;

-- Enseignant et admin : tout. Élève : rien en direct, seulement les fonctions ci-dessous.
drop policy if exists nyaoc_editions_elevated on public.nyaoc_editions;
create policy nyaoc_editions_elevated on public.nyaoc_editions for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));
drop policy if exists nyaoc_days_elevated on public.nyaoc_days;
create policy nyaoc_days_elevated on public.nyaoc_days for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));
drop policy if exists nyaoc_players_elevated on public.nyaoc_players;
create policy nyaoc_players_elevated on public.nyaoc_players for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));
drop policy if exists nyaoc_inputs_elevated on public.nyaoc_inputs;
create policy nyaoc_inputs_elevated on public.nyaoc_inputs for all to authenticated
  using ((select private.is_elevated())) with check ((select private.is_elevated()));

-- Ouverture du jour N : le N décembre à opens_hour, heure de Paris.
create or replace function public.nyaoc_day_opens_at(p_year integer, p_day integer, p_hour integer)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select make_timestamptz(p_year, 12, p_day, p_hour, 0, 0, 'Europe/Paris');
$$;

-- Édition de l'élève pour une version : jours ouverts (énoncés sans données ni réponse), son avancement,
-- et le nombre d'élèves de sa classe qui ont résolu chaque jour (sans les noms).
create or replace function public.nyaoc_mine(p_niveau text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_classe text;
  v_edition public.nyaoc_editions;
begin
  if v_uid is null or p_niveau not in ('premiere', 'terminale') then
    return null;
  end if;
  select * into v_edition from public.nyaoc_editions e
  where e.year = extract(year from (now() at time zone 'Europe/Paris') - interval '20 days')::integer
  order by e.year desc limit 1;
  if v_edition.id is null then
    return null;
  end if;
  select p.classe into v_classe from public.profiles p where p.id = v_uid;

  return jsonb_build_object(
    'year', v_edition.year,
    'title', v_edition.title,
    'intro', v_edition.intro ->> p_niveau,
    'opensHour', v_edition.opens_hour,
    'classe', v_classe,
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', d.day,
        'title', d.title,
        'statement', d.statement,
        'mine', (
          select jsonb_build_object('attempts', i.attempts, 'solvedAt', i.solved_at, 'lastWrongAt', i.last_wrong_at)
          from public.nyaoc_inputs i
          where i.edition_id = d.edition_id and i.user_id = v_uid and i.niveau = d.niveau and i.day = d.day
        ),
        'classSolved', case when v_classe is null then 0 else (
          select count(*)::integer from public.nyaoc_inputs i
          join public.profiles p on p.id = i.user_id
          where i.edition_id = d.edition_id and i.niveau = d.niveau and i.day = d.day
            and i.solved_at is not null and p.classe = v_classe
        ) end
      ) order by d.day)
      from public.nyaoc_days d
      where d.edition_id = v_edition.id and d.niveau = p_niveau
        and public.nyaoc_day_opens_at(v_edition.year, d.day, v_edition.opens_hour) <= now()
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.nyaoc_mine(text) from public, anon;
grant execute on function public.nyaoc_mine(text) to authenticated;
revoke all on function public.nyaoc_day_opens_at(integer, integer, integer) from public, anon;
grant execute on function public.nyaoc_day_opens_at(integer, integer, integer) to authenticated, service_role;
