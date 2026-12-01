-- LA-ONLY schema: venues, events, comments, votes, flags, profiles, venue_daily_stats
-- RLS, triggers, and the venues_near() PostGIS radius function.

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users, adds a public handle)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are publicly readable"
  on public.profiles for select
  using (true);

create policy "users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- auto-create a profile with a random handle when a user first signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, handle)
  values (new.id, 'local_' || substr(replace(new.id::text, '-', ''), 1, 8));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- venues
-- ---------------------------------------------------------------------------
create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  neighborhood text not null,
  address text not null,
  lat double precision not null,
  lng double precision not null,
  geom geography(Point, 4326),
  hours text,
  cover text,
  tags text[] not null default '{}',
  phone text,
  website text,
  instagram text,
  approved boolean not null default true,
  submitted_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index venues_geom_idx on public.venues using gist (geom);
create index venues_neighborhood_idx on public.venues (neighborhood);

create or replace function public.venues_set_geom()
returns trigger
language plpgsql
as $$
begin
  new.geom := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
  return new;
end;
$$;

create trigger venues_geom_trigger
  before insert or update of lat, lng on public.venues
  for each row execute function public.venues_set_geom();

alter table public.venues enable row level security;

create policy "approved venues are publicly readable"
  on public.venues for select
  using (approved = true or submitted_by = auth.uid());

create policy "authenticated users can submit venues"
  on public.venues for insert
  to authenticated
  with check (submitted_by = auth.uid());

-- ---------------------------------------------------------------------------
-- events (tonight's lineup, keyed by LA calendar date)
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  event_date date not null,
  title text not null,
  description text,
  start_time text,
  cover text,
  source text not null default 'community',
  submitted_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index events_venue_date_idx on public.events (venue_id, event_date);

alter table public.events enable row level security;

create policy "events are publicly readable"
  on public.events for select
  using (true);

create policy "authenticated users can post events"
  on public.events for insert
  to authenticated
  with check (submitted_by = auth.uid());

-- ---------------------------------------------------------------------------
-- comments (LA-"today"-scoped, 280 char cap, auto-hide after 3 flags)
-- ---------------------------------------------------------------------------
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  body text not null check (char_length(body) <= 280 and char_length(body) > 0),
  comment_date date not null,
  flag_count int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index comments_venue_date_idx on public.comments (venue_id, comment_date);

alter table public.comments enable row level security;

create policy "visible comments are publicly readable"
  on public.comments for select
  using (hidden = false or user_id = auth.uid());

create policy "authenticated users can post comments"
  on public.comments for insert
  to authenticated
  with check (user_id = auth.uid());

-- LA "today" + 5 comments/user/venue/night max, enforced server-side
create or replace function public.comments_before_insert()
returns trigger
language plpgsql
as $$
declare
  la_today date := (now() at time zone 'America/Los_Angeles')::date;
  nightly_count int;
begin
  new.comment_date := la_today;

  select count(*) into nightly_count
  from public.comments
  where venue_id = new.venue_id
    and user_id = new.user_id
    and comment_date = la_today;

  if nightly_count >= 5 then
    raise exception 'Comment limit reached: 5 comments per venue per night';
  end if;

  return new;
end;
$$;

create trigger comments_before_insert_trigger
  before insert on public.comments
  for each row execute function public.comments_before_insert();

-- ---------------------------------------------------------------------------
-- votes (one up/down per user per venue, changeable)
-- ---------------------------------------------------------------------------
create table public.votes (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  vote_type text not null check (vote_type in ('up', 'down')),
  created_at timestamptz not null default now(),
  unique (venue_id, user_id)
);

alter table public.votes enable row level security;

create policy "votes are publicly readable"
  on public.votes for select
  using (true);

create policy "authenticated users can cast votes"
  on public.votes for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "authenticated users can change their vote"
  on public.votes for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "authenticated users can remove their vote"
  on public.votes for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- flags (comment moderation; auto-hide at 3 flags)
-- ---------------------------------------------------------------------------
create table public.flags (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (comment_id, user_id)
);

alter table public.flags enable row level security;

create policy "authenticated users can flag comments"
  on public.flags for insert
  to authenticated
  with check (user_id = auth.uid());

create or replace function public.flags_after_insert()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.comments
  set flag_count = flag_count + 1,
      hidden = (flag_count + 1) >= 3
  where id = new.comment_id;
  return new;
end;
$$;

create trigger flags_after_insert_trigger
  after insert on public.flags
  for each row execute function public.flags_after_insert();

-- ---------------------------------------------------------------------------
-- venue_daily_stats (rollup, refreshed nightly by the cron/scraper job)
-- ---------------------------------------------------------------------------
create table public.venue_daily_stats (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  stat_date date not null,
  upvotes int not null default 0,
  downvotes int not null default 0,
  comment_count int not null default 0,
  unique (venue_id, stat_date)
);

create index venue_daily_stats_date_idx on public.venue_daily_stats (stat_date);

alter table public.venue_daily_stats enable row level security;

create policy "venue daily stats are publicly readable"
  on public.venue_daily_stats for select
  using (true);

create or replace function public.refresh_venue_daily_stats(target_date date default (now() at time zone 'America/Los_Angeles')::date)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.venue_daily_stats (venue_id, stat_date, upvotes, downvotes, comment_count)
  select
    v.id,
    target_date,
    coalesce(sum(case when vo.vote_type = 'up' then 1 else 0 end), 0),
    coalesce(sum(case when vo.vote_type = 'down' then 1 else 0 end), 0),
    coalesce((select count(*) from public.comments c where c.venue_id = v.id and c.comment_date = target_date), 0)
  from public.venues v
  left join public.votes vo on vo.venue_id = v.id
  group by v.id
  on conflict (venue_id, stat_date)
  do update set
    upvotes = excluded.upvotes,
    downvotes = excluded.downvotes,
    comment_count = excluded.comment_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- venues_near(): PostGIS radius search, nearest-first
-- ---------------------------------------------------------------------------
create or replace function public.venues_near(
  p_lat double precision,
  p_lng double precision,
  p_radius_km double precision default 16
)
returns table (
  id uuid,
  name text,
  neighborhood text,
  address text,
  lat double precision,
  lng double precision,
  hours text,
  cover text,
  tags text[],
  distance_km double precision
)
language sql
stable
as $$
  select
    v.id,
    v.name,
    v.neighborhood,
    v.address,
    v.lat,
    v.lng,
    v.hours,
    v.cover,
    v.tags,
    ST_Distance(v.geom, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography) / 1000 as distance_km
  from public.venues v
  where v.approved = true
    and ST_DWithin(v.geom, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography, p_radius_km * 1000)
  order by distance_km asc;
$$;
