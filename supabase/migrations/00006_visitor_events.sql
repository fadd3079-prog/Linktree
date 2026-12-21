-- Visitor activity: page views + clicks with traffic source (referrer/UTM).
create table if not exists public.visitor_events (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  event_type text not null check (event_type in ('view','click')),
  path text not null default '/',
  link_id text,
  link_title text,
  source text not null default 'Direct',
  source_domain text,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device text,
  browser text,
  os text,
  ip text,
  user_agent text,
  is_bot boolean not null default false,
  visitor_key text,
  created_at timestamptz not null default now()
);
create index if not exists visitor_events_created_idx on public.visitor_events (created_at desc);
create index if not exists visitor_events_source_idx on public.visitor_events (source, created_at desc);
create index if not exists visitor_events_session_idx on public.visitor_events (session_id, created_at);
alter table public.visitor_events enable row level security;
revoke all on public.visitor_events from public, anon, authenticated;
grant select, insert, update, delete on public.visitor_events to service_role;
