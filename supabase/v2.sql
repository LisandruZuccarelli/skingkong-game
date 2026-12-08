-- Migration v2 (à exécuter UNE fois dans Supabase → SQL Editor, sur une base créée avec l'ancien schema.sql).
-- Sans perte : profils, sauvegardes, résultats et rapports de bugs sont conservés.
--  1. classements : GENERAL, PAR NIVEAU, DU JOUR et INFINI uniquement (plus de SEMAINE, de TOUS / AMIS) ;
--  2. scores des mini-jeux (Infini en mètres, « 1 gorille vs 100 humains » en points) ;
--  3. suppression du système d'amis (table et fonctions devenues inutiles) ;
--  4. tag LISTE SKINGKONG pour Mayo et Ritonlekong.
-- Puis : npm run sql et exécuter supabase/levels.sql (limites des nouveaux niveaux).

-- ---------------------------------------------------------------- 2. scores des mini-jeux
create table if not exists public.scores (
  id bigserial primary key,
  user_id uuid not null references auth.users on delete cascade,
  mode text not null check (mode in ('infinite', 'horde')),
  score int not null check (score >= 0 and score <= 1000000),
  day int not null,
  created_at timestamptz not null default now()
);
alter table public.scores enable row level security;   -- aucune politique : accès uniquement via les fonctions
create index if not exists scores_mode_score on public.scores (mode, score desc);
create index if not exists scores_user on public.scores (user_id, created_at desc);

-- p_time : durée de la partie (s). Mêmes garde-fous que submit_run : vraisemblance, cadence, volume.
create or replace function public.submit_score(p_mode text, p_score int, p_time numeric) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  last_at timestamptz;
  n int;
  d int := floor(extract(epoch from now()) / 86400);
  r bigint; tot bigint;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_mode not in ('infinite', 'horde') then raise exception 'unknown_mode'; end if;
  if p_score is null or p_score < 0 or p_score > 1000000 or p_time is null or p_time <= 0 or p_time > 7200 then raise exception 'bad_run'; end if;
  -- Infini : Kong glisse au plus à 20 m/s ; horde : 60 points par seconde au plus
  if p_mode = 'infinite' and p_score > p_time * 25 + 20 then raise exception 'impossible_time'; end if;
  if p_mode = 'horde' and p_score > p_time * 60 + 100 then raise exception 'impossible_time'; end if;
  select max(created_at) into last_at from scores where user_id = uid;
  if last_at is not null and now() - last_at < interval '2 seconds' then raise exception 'too_fast'; end if;
  if last_at is not null and extract(epoch from now() - last_at) < p_time * 0.8 then raise exception 'impossible_time'; end if;
  select count(*) into n from scores where user_id = uid and day = d;
  if n >= 300 then raise exception 'too_many'; end if;
  insert into scores (user_id, mode, score, day) values (uid, p_mode, p_score, d);
  with best as (select user_id, max(score) s from scores where mode = p_mode group by user_id),
       ranked as (select user_id, rank() over (order by s desc) rk, count(*) over () total from best)
  select rk, total into r, tot from ranked where user_id = uid;
  return json_build_object('rank', r, 'total', tot);
end $$;
revoke execute on function public.submit_score(text, int, numeric) from public, anon;
grant execute on function public.submit_score(text, int, numeric) to authenticated;

-- ---------------------------------------------------------------- 1. classements
-- p_scope : global (niveaux terminés puis somme des meilleurs temps) | level | daily (meilleur temps sur p_level)
--           | infinite | horde (meilleur score, le plus grand gagne). p_filter est ignoré (gardé pour les anciens clients).
create or replace function public.leaderboard(p_scope text, p_filter text default 'all', p_level text default null, p_limit int default 50)
returns table (rank bigint, user_id uuid, pseudo text, skin text, estp boolean, total_time numeric, levels bigint, is_me boolean, total bigint)
language sql stable security definer set search_path = public as $$
  with params as (select floor(extract(epoch from now()) / 86400)::int as d),
  src as (
    select r.user_id, r.level, r.time from runs r, params
    where p_scope in ('global', 'level', 'daily')
      and (p_scope = 'global' or r.level = p_level)
      and (p_scope <> 'global' or r.level <> 'DAY')
      and (p_scope <> 'daily' or r.day = params.d)
  ),
  best as (select s.user_id, s.level, min(s.time) as t from src s group by s.user_id, s.level),
  agg as (
    select b.user_id, sum(b.t) as total_time, count(*) as levels from best b group by b.user_id
    union all
    select sc.user_id, max(sc.score)::numeric, 0::bigint from scores sc
    where p_scope in ('infinite', 'horde') and sc.mode = p_scope group by sc.user_id
  ),
  filt as (select a.*, p.pseudo::text as pseudo, p.skin, p.estp from agg a join profiles p on p.id = a.user_id),
  ranked as (
    select rank() over (order by case when p_scope = 'global' then -f.levels else 0 end,
                                 case when p_scope in ('infinite', 'horde') then -f.total_time else f.total_time end, f.pseudo) as rank,
           f.user_id, f.pseudo, f.skin, f.estp, f.total_time, f.levels,
           coalesce(f.user_id = auth.uid(), false) as is_me, count(*) over () as total
    from filt f
  )
  select * from ranked where rank <= least(greatest(p_limit, 1), 100) or is_me order by rank
$$;
grant execute on function public.leaderboard(text, text, text, int) to anon, authenticated;

-- ---------------------------------------------------------------- 3. plus de système d'amis
drop function if exists public.add_friend(text);
drop function if exists public.remove_friend(uuid);
drop function if exists public.my_friends();
drop table if exists public.friends;

-- ---------------------------------------------------------------- 4. tag LISTE SKINGKONG
update public.profiles set estp = true where pseudo in ('Mayo', 'Ritonlekong', 'AlexAppo');
