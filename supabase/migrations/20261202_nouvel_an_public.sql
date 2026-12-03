-- New Year Advent of Code : énoncés des jours ouverts lisibles sans compte.
-- L'éditeur et la vérification restent réservés aux élèves connectés (nyaoc_mine sans uid
-- ne renvoie ni avancement ni données personnelles).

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
  if p_niveau not in ('premiere', 'terminale') then
    return null;
  end if;
  select * into v_edition from public.nyaoc_editions e
  where e.year = extract(year from (now() at time zone 'Europe/Paris') - interval '20 days')::integer
  order by e.year desc limit 1;
  if v_edition.id is null then
    return null;
  end if;
  if v_uid is not null then
    select p.classe into v_classe from public.profiles p where p.id = v_uid;
  end if;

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
        'mine', case when v_uid is null then null else (
          select jsonb_build_object('attempts', i.attempts, 'solvedAt', i.solved_at, 'lastWrongAt', i.last_wrong_at)
          from public.nyaoc_inputs i
          where i.edition_id = d.edition_id and i.user_id = v_uid and i.niveau = d.niveau and i.day = d.day
        ) end,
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

grant execute on function public.nyaoc_mine(text) to anon, authenticated;
