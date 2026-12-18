-- Vertika : schéma initial
-- Source : document d'architecture, niveau 3 « Schéma SQL ».
-- Appliqué par `supabase db reset` en local et `supabase db push` en production.

create type public.job_status as enum ('queued', 'running', 'succeeded', 'failed', 'canceled');
create type public.job_step as enum ('ingest', 'audio', 'transcribe', 'moments', 'snap', 'reframe', 'render', 'deliver');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  stripe_customer_id text unique,
  plan text not null default 'free' check (plan in ('free', 'starter', 'pro', 'business')),
  created_at timestamptz not null default now()
);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('upload', 'youtube')),
  s3_key text,
  youtube_url text,
  duration_s numeric,
  width int,
  height int,
  status text not null default 'pending' check (status in ('pending', 'ready', 'rejected', 'deleted')),
  created_at timestamptz not null default now(),
  delete_after timestamptz not null default now() + interval '7 days'
);
create index sources_user on public.sources (user_id);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  source_id uuid not null references public.sources (id) on delete cascade,
  status public.job_status not null default 'queued',
  step public.job_step not null default 'ingest',
  options jsonb not null default '{}',      -- durée cible, style, musique, langue
  credits_reserved int not null check (credits_reserved > 0),
  attempts int not null default 0,
  max_attempts int not null default 3,
  run_after timestamptz not null default now(),
  locked_by text,
  locked_until timestamptz,
  progress real not null default 0,
  cost jsonb not null default '{}',         -- secondes CPU, tokens, minutes transcrites
  error_code text,
  error_detail text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index jobs_user on public.jobs (user_id);
create index jobs_queued on public.jobs (run_after) where status = 'queued';
create index jobs_running on public.jobs (locked_until) where status = 'running';

create table public.clips (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rank int not null,
  start_s numeric not null,
  end_s numeric not null check (end_s > start_s),
  title text,
  hook text,
  score int check (score between 0 and 100),
  s3_key text,
  thumb_key text,
  created_at timestamptz not null default now(),
  delete_after timestamptz not null default now() + interval '30 days',
  unique (job_id, rank)
);
create index clips_user on public.clips (user_id);

create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null,
  reason text not null check (reason in ('grant', 'expire', 'reserve', 'refund', 'adjust')),
  job_id uuid references public.jobs (id) on delete set null,
  stripe_invoice_id text,
  created_at timestamptz not null default now(),
  unique (stripe_invoice_id, reason)
);
create index credit_ledger_user on public.credit_ledger (user_id);

-- security_invoker : la vue applique la RLS de credit_ledger.
-- Sans cette option, une vue s'exécute avec les droits de son propriétaire
-- et chaque utilisateur verrait le solde de tous les autres.
create view public.credit_balance with (security_invoker = true) as
  select user_id, coalesce(sum(delta), 0)::int as balance
  from public.credit_ledger
  group by user_id;

create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  stripe_subscription_id text unique not null,
  price_id text not null,
  status text not null,
  current_period_end timestamptz not null,
  updated_at timestamptz not null default now()
);

create table public.stripe_events (
  id text primary key,                      -- identifiant evt_… de Stripe
  type text not null,
  received_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security : lecture limitée au propriétaire, écritures par la clé de service
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.sources enable row level security;
alter table public.jobs enable row level security;
alter table public.clips enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.subscriptions enable row level security;
alter table public.stripe_events enable row level security;  -- aucune politique : service uniquement

create policy own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy own_sources on public.sources for select to authenticated using (user_id = (select auth.uid()));
create policy own_jobs on public.jobs for select to authenticated using (user_id = (select auth.uid()));
create policy own_clips on public.clips for select to authenticated using (user_id = (select auth.uid()));
create policy own_credits on public.credit_ledger for select to authenticated using (user_id = (select auth.uid()));
create policy own_subscription on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Nouveau compte : profil + 30 crédits de l'offre gratuite
-- ---------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email) values (new.id, coalesce(new.email, ''));
  insert into public.credit_ledger (user_id, delta, reason) values (new.id, 30, 'grant');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Création d'une tâche : vérifie la source, réserve les crédits, crée la tâche.
-- Une seule transaction, avec un verrou sur le profil : deux requêtes
-- simultanées ne peuvent pas dépenser deux fois les mêmes crédits.
-- ---------------------------------------------------------------------------

create function public.create_job(p_user_id uuid, p_source_id uuid, p_options jsonb default '{}')
returns public.jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_duration numeric;
  v_credits int;
  v_balance int;
  v_job public.jobs;
begin
  perform 1 from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'profile_not_found' using errcode = 'P0002';
  end if;

  select duration_s into v_duration
  from public.sources
  where id = p_source_id and user_id = p_user_id and status = 'ready';
  if v_duration is null then
    raise exception 'source_not_ready' using errcode = 'P0001';
  end if;

  -- 1 crédit = 1 minute de vidéo source, arrondie à la minute supérieure
  v_credits := greatest(1, ceil(v_duration / 60.0)::int);

  select coalesce(sum(delta), 0) into v_balance from public.credit_ledger where user_id = p_user_id;
  if v_balance < v_credits then
    raise exception 'insufficient_credits'
      using errcode = 'P0001', detail = format('needed=%s balance=%s', v_credits, v_balance);
  end if;

  insert into public.jobs (user_id, source_id, options, credits_reserved)
  values (p_user_id, p_source_id, coalesce(p_options, '{}'), v_credits)
  returning * into v_job;

  insert into public.credit_ledger (user_id, delta, reason, job_id)
  values (p_user_id, -v_credits, 'reserve', v_job.id);

  return v_job;
end;
$$;

-- ---------------------------------------------------------------------------
-- Fin de tâche en échec définitif : passe en failed et rend les crédits.
-- Ne fait rien si la tâche n'est plus en cours (appel répété sans effet).
-- ---------------------------------------------------------------------------

create function public.fail_job(p_job_id uuid, p_error_code text, p_error_detail text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.jobs;
begin
  update public.jobs
  set status = 'failed', error_code = p_error_code, error_detail = p_error_detail,
      finished_at = now(), locked_by = null, locked_until = null
  where id = p_job_id and status in ('queued', 'running')
  returning * into v_job;

  if v_job.id is null then
    return false;
  end if;

  insert into public.credit_ledger (user_id, delta, reason, job_id)
  values (v_job.user_id, v_job.credits_reserved, 'refund', v_job.id);
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Erreur temporaire ou verrou expiré : remise en file avec attente 1, 4, 16 min,
-- ou échec définitif (avec remboursement) quand les essais sont épuisés.
-- ---------------------------------------------------------------------------

create function public.retry_or_fail_job(p_job_id uuid, p_error_code text, p_error_detail text default null)
returns public.job_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.jobs;
begin
  select * into v_job from public.jobs where id = p_job_id for update;
  if v_job.id is null or v_job.status <> 'running' then
    return v_job.status;
  end if;

  if v_job.attempts < v_job.max_attempts then
    update public.jobs
    set status = 'queued', locked_by = null, locked_until = null,
        error_code = p_error_code, error_detail = p_error_detail,
        run_after = now() + make_interval(mins => power(4, greatest(v_job.attempts, 1) - 1)::int)
    where id = p_job_id;
    return 'queued';
  end if;

  perform public.fail_job(p_job_id, p_error_code, p_error_detail);
  return 'failed';
end;
$$;

create function public.reap_stale_jobs()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_count int := 0;
begin
  for v_id in
    select id from public.jobs
    where status = 'running' and locked_until < now()
    for update skip locked
  loop
    perform public.retry_or_fail_job(v_id, 'lock_expired', 'Le worker a cessé de prolonger son verrou.');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Ces fonctions contournent la RLS : réservées à la clé de service.
revoke all on function public.create_job(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.fail_job(uuid, text, text) from public, anon, authenticated;
revoke all on function public.retry_or_fail_job(uuid, text, text) from public, anon, authenticated;
revoke all on function public.reap_stale_jobs() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

grant execute on function public.create_job(uuid, uuid, jsonb) to service_role;
grant execute on function public.fail_job(uuid, text, text) to service_role;
grant execute on function public.retry_or_fail_job(uuid, text, text) to service_role;
grant execute on function public.reap_stale_jobs() to service_role;

-- Progression en direct dans l'interface
alter publication supabase_realtime add table public.jobs;
