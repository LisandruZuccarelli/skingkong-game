-- SkingKong : schéma Supabase (étape 6). À exécuter une fois dans Supabase > SQL Editor,
-- puis exécuter supabase/levels.sql (limites anti-triche des niveaux, généré par `npm run sql`).
-- Sécurité :
--  * les mots de passe sont gérés par Supabase Auth (hachage bcrypt côté serveur) ; l'e-mail reste dans auth.users, jamais exposé ;
--  * Row Level Security partout : chacun ne lit / n'écrit que sa sauvegarde et sa liste d'amis ;
--  * les résultats passent uniquement par submit_run(), qui vérifie le niveau, le temps minimal plausible,
--    les forfaits, le temps réellement écoulé et limite le débit (2 s entre deux envois, 300 par jour).

create extension if not exists citext;

-- ---------------------------------------------------------------- profils publics
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  pseudo citext unique not null check (pseudo ~ '^[A-Za-z0-9_-]{3,16}$'),
  estp boolean not null default false,          -- membre de la liste ESTP Cachan (classement dédié)
  skin text not null default 'classic' check (length(skin) <= 24),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profils lisibles" on public.profiles;
create policy "profils lisibles" on public.profiles for select using (true);
drop policy if exists "modifier son profil" on public.profiles;
create policy "modifier son profil" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (skin) on public.profiles to authenticated;   -- le pseudo ne se change pas

-- profil créé à l'inscription à partir des métadonnées (pseudo, estp)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, pseudo, estp)
  values (new.id, new.raw_user_meta_data ->> 'pseudo', false);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.pseudo_available(p_pseudo text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_pseudo ~ '^[A-Za-z0-9_-]{3,16}$' and not exists (select 1 from profiles where pseudo = p_pseudo::citext)
$$;

-- ---------------------------------------------------------------- sauvegarde cloud
create table if not exists public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 262144),
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
drop policy if exists "sa sauvegarde" on public.saves;
create policy "sa sauvegarde" on public.saves for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create or replace function public.touch_save() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before insert or update on public.saves for each row execute function public.touch_save();

-- ---------------------------------------------------------------- niveaux et résultats
create table if not exists public.level_limits (
  level text primary key,
  min_time numeric(8,2) not null,
  max_coins int not null
);
alter table public.level_limits enable row level security;
drop policy if exists "limites lisibles" on public.level_limits;
create policy "limites lisibles" on public.level_limits for select using (true);

create table if not exists public.runs (
  id bigserial primary key,
  user_id uuid not null references auth.users on delete cascade,
  level text not null references public.level_limits,
  time numeric(8,2) not null,
  coins int not null,
  deaths int not null,
  day int not null,      -- jour UTC (epoch / 86400)
  week int not null,     -- semaine UTC commençant le lundi
  created_at timestamptz not null default now()
);
alter table public.runs enable row level security;   -- aucune politique : accès uniquement via les fonctions ci-dessous
create index if not exists runs_level_time on public.runs (level, time);
create index if not exists runs_level_day on public.runs (level, day);
create index if not exists runs_user_time on public.runs (user_id, created_at desc);

create or replace function public.submit_run(p_level text, p_time numeric, p_coins int, p_deaths int) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  lim level_limits;
  last_at timestamptz;
  n int;
  d int := floor(extract(epoch from now()) / 86400);
  r bigint; tot bigint;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into lim from level_limits where level = p_level;
  if not found then raise exception 'unknown_level'; end if;
  if p_time is null or p_time < lim.min_time then raise exception 'impossible_time'; end if;
  if p_time > 3600 or p_coins is null or p_coins < 0 or p_coins > lim.max_coins or p_deaths is null or p_deaths < 0 then raise exception 'bad_run'; end if;
  select max(created_at) into last_at from runs where user_id = uid and day >= 0; -- les temps rattrapés (day = -1) ne comptent pas
  if last_at is not null and now() - last_at < interval '2 seconds' then raise exception 'too_fast'; end if;
  -- on ne peut pas finir un niveau en 40 s si le résultat précédent date d'il y a 10 s
  if last_at is not null and extract(epoch from now() - last_at) < p_time * 0.8 then raise exception 'impossible_time'; end if;
  select count(*) into n from runs where user_id = uid and day = d;
  if n >= 300 then raise exception 'too_many'; end if;
  insert into runs (user_id, level, time, coins, deaths, day, week)
  values (uid, p_level, round(p_time, 2), p_coins, p_deaths, d, floor((d + 3) / 7.0));
  with best as (select user_id, min(time) t from runs where level = p_level group by user_id),
       ranked as (select user_id, rank() over (order by t) rk, count(*) over () total from best)
  select rk, total into r, tot from ranked where user_id = uid;
  return json_build_object('rank', r, 'total', tot);
end $$;

-- ---------------------------------------------------------------- scores des mini-jeux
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

-- ---------------------------------------------------------------- classements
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


-- droits, politiques optimisées et index : voir harden.sql (inclus ici pour une installation neuve)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.submit_run(text, numeric, int, int) from public, anon;
grant execute on function public.submit_run(text, numeric, int, int) to authenticated;
grant execute on function public.leaderboard(text, text, text, int) to anon, authenticated;
grant execute on function public.pseudo_available(text) to anon, authenticated;
revoke execute on function public.touch_save() from public, anon, authenticated;
alter function public.touch_save() set search_path = '';

-- politiques réservées aux connectés, auth.uid() évalué une seule fois par requête
drop policy if exists "modifier son profil" on public.profiles;
create policy "modifier son profil" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists "sa sauvegarde" on public.saves;
create policy "sa sauvegarde" on public.saves for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- rattrapage des meilleurs temps (voir backfill.sql)
-- Rattrapage des meilleurs temps : niveaux terminés en invité (avant la création du compte),
-- sur un autre appareil, ou dont l'envoi a échoué. Le jeu envoie les temps de la sauvegarde à la connexion.
--  - mêmes contrôles de vraisemblance que submit_run (temps minimum, forfaits, chutes) ;
--  - pas de contrôle de cadence (plusieurs niveaux partent d'un coup) ;
--  - inséré seulement s'il bat le meilleur temps du joueur sur ce niveau ;
--  - day = week = -1 : n'entre jamais dans les classements du jour et de la semaine.
create or replace function public.submit_best(p_level text, p_time numeric, p_coins int, p_deaths int) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  lim level_limits;
  n int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into lim from level_limits where level = p_level;
  if not found then raise exception 'unknown_level'; end if;
  if p_time is null or p_time < lim.min_time then raise exception 'impossible_time'; end if;
  if p_time > 3600 or p_coins is null or p_coins < 0 or p_coins > lim.max_coins or p_deaths is null or p_deaths < 0 then raise exception 'bad_run'; end if;
  if exists (select 1 from runs where user_id = uid and level = p_level and time <= round(p_time, 2)) then
    return json_build_object('inserted', false);
  end if;
  select count(*) into n from runs where user_id = uid and created_at > now() - interval '1 day';
  if n >= 300 then raise exception 'too_many'; end if;
  insert into runs (user_id, level, time, coins, deaths, day, week)
  values (uid, p_level, round(p_time, 2), p_coins, p_deaths, -1, -1);
  return json_build_object('inserted', true);
end $$;

revoke execute on function public.submit_best(text, numeric, int, int) from public, anon;
grant execute on function public.submit_best(text, numeric, int, int) to authenticated;


-- Surveillance des bugs : plantages, erreurs JavaScript et signalements des joueurs (src/game/bugs.js).
--  - envois anonymes : aucune colonne ne relie un rapport à un compte ;
--  - la table n'est lisible par personne via l'API (RLS sans politique) : lecture depuis le tableau de bord Supabase ;
--  - les erreurs identiques (même empreinte, même version, même jour) sont regroupées : on incrémente « hits » ;
--  - volume plafonné par jour (1000 erreurs différentes, 300 signalements) : au-delà, les envois sont ignorés sans erreur.
create table if not exists public.bug_reports (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('crash', 'error', 'report')),
  fp text not null,
  message text not null,
  stack text not null default '',
  context jsonb not null default '{}'::jsonb,
  version text not null default '',
  day int not null,
  hits int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create unique index if not exists bug_reports_group on public.bug_reports (fp, version, day) where kind <> 'report';
create index if not exists bug_reports_day on public.bug_reports (day, kind);
alter table public.bug_reports enable row level security;
revoke all on public.bug_reports from anon, authenticated;

create or replace function public.report_bug(p_kind text, p_fp text, p_message text, p_stack text, p_context jsonb, p_version text) returns void
language plpgsql security definer set search_path = public as $$
declare
  d int := floor(extract(epoch from now()) / 86400);
  n int;
begin
  if p_kind not in ('crash', 'error', 'report') or coalesce(length(p_fp), 0) not between 1 and 32
     or coalesce(length(p_message), 0) = 0 then raise exception 'bad_report'; end if;
  if p_context is not null and (jsonb_typeof(p_context) <> 'object' or pg_column_size(p_context) > 6000) then raise exception 'bad_report'; end if;
  if p_kind = 'report' then
    select count(*) into n from bug_reports where day = d and kind = 'report';
    if n >= 300 then return; end if;
    insert into bug_reports (kind, fp, message, stack, context, version, day)
    values ('report', p_fp, left(p_message, 600), '', coalesce(p_context, '{}'::jsonb), left(coalesce(p_version, ''), 40), d);
    return;
  end if;
  update bug_reports set hits = least(hits + 1, 1000000), last_at = now(), context = coalesce(p_context, context)
   where fp = p_fp and version = left(coalesce(p_version, ''), 40) and day = d and kind <> 'report';
  if found then return; end if;
  select count(*) into n from bug_reports where day = d and kind <> 'report';
  if n >= 1000 then return; end if;
  insert into bug_reports (kind, fp, message, stack, context, version, day)
  values (p_kind, p_fp, left(p_message, 300), left(coalesce(p_stack, ''), 2000), coalesce(p_context, '{}'::jsonb), left(coalesce(p_version, ''), 40), d)
  on conflict (fp, version, day) where kind <> 'report'
  do update set hits = least(bug_reports.hits + 1, 1000000), last_at = now();
end $$;

revoke execute on function public.report_bug(text, text, text, text, jsonb, text) from public;
grant execute on function public.report_bug(text, text, text, text, jsonb, text) to anon, authenticated;

-- Lecture (tableau de bord / SQL) : erreurs des 7 derniers jours, les plus fréquentes d'abord
--   select kind, message, sum(hits) hits, max(version) version, max(last_at) last
--   from bug_reports where day >= floor(extract(epoch from now()) / 86400) - 7
--   group by kind, message order by hits desc;
