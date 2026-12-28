-- Separate global price cache. No garage, session or storage data is read here.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create table public.fuel_catalog (
  region smallint primary key check (region=23),
  source_date date,
  checked_at timestamptz,
  stations jsonb not null default '[]'::jsonb check (jsonb_typeof(stations)='array'),
  requested_at timestamptz,
  ticket uuid
);
alter table public.fuel_catalog enable row level security;
revoke all on table public.fuel_catalog from public, anon, authenticated;
grant select (region,source_date,checked_at,stations) on public.fuel_catalog to authenticated;
grant select, update on public.fuel_catalog to service_role;
create policy read_regional_fuel on public.fuel_catalog for select to authenticated using (region=23);
insert into public.fuel_catalog(region) values (23);

-- UTC. 07:17 Moscow time. Skip both later slots when the morning run succeeded.
select cron.schedule('carzip-rosneft-krasnodar', '17 4,9,15 * * *', $cron$
with pending as (
  update public.fuel_catalog set ticket=gen_random_uuid(), requested_at=now()
  where region=23
    and (checked_at is null or checked_at < (date_trunc('day',now() at time zone 'UTC') at time zone 'UTC') + interval '4 hours')
    and (requested_at is null or requested_at < now() - interval '30 minutes')
  returning ticket
)
select net.http_post(
  url:='https://mdjqvgyutdcvveonedrx.supabase.co/functions/v1/rosneft-prices',
  headers:=jsonb_build_object('Content-Type','application/json','x-fuel-ticket', ticket::text),
  body:='{}'::jsonb,timeout_milliseconds:=55000
) as request_id from pending;
$cron$);

-- Trigger once on setup, after deploying the worker with its own ticket check.
with pending as (
  update public.fuel_catalog set ticket=gen_random_uuid(), requested_at=now()
  where region=23
  returning ticket
)
select net.http_post(
  url:='https://mdjqvgyutdcvveonedrx.supabase.co/functions/v1/rosneft-prices',
  headers:=jsonb_build_object('Content-Type','application/json','x-fuel-ticket', ticket::text),
  body:='{}'::jsonb,timeout_milliseconds:=55000
) as request_id from pending;
