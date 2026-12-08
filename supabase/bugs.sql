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
