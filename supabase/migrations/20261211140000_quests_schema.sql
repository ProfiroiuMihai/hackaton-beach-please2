-- Festival Quest: everything lives in its own schema, apart from the other apps
-- in this Supabase project. Only the server (secret key = service_role) reads
-- and writes; the browser never talks to these tables directly.

create schema if not exists quests;

grant usage on schema quests to service_role;
alter default privileges in schema quests grant all on tables to service_role;
alter default privileges in schema quests grant all on sequences to service_role;
alter default privileges in schema quests grant all on functions to service_role;

-- Who asks for clips: a sponsor brand, or the festival itself.
create table quests.brands (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  color       text not null default '#ff3d7f',
  tagline     text,
  budget_eur  numeric(10,2) not null default 0,
  is_festival boolean not null default false,
  created_at  timestamptz not null default now()
);

-- A mission shown in the Quests tab. Created from a sponsor brief by the AI.
create table quests.quests (
  id            uuid primary key default gen_random_uuid(),
  brand_id      uuid not null references quests.brands(id) on delete cascade,
  code          text unique,
  title         text not null,
  description   text not null,
  brief         text,
  must_show     text,
  verify_rules  jsonb not null default '{}'::jsonb,
  target        jsonb not null default '{}'::jsonb,
  points        int  not null default 80 check (points >= 0),
  reward        text,
  clips_wanted  int  not null default 30 check (clips_wanted > 0),
  deadline      timestamptz,
  emoji         text not null default '🎬',
  status        text not null default 'live' check (status in ('draft', 'live', 'closed')),
  sort          int  not null default 0,
  created_at    timestamptz not null default now()
);
create index quests_brand_idx on quests.quests (brand_id);

-- A festival-goer. Name + age stand in for the ticket login.
create table quests.participants (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  age          int check (age between 12 and 99),
  avatar_color text not null default '#ffb800',
  is_seed      boolean not null default false,
  created_at   timestamptz not null default now()
);

-- One filmed clip for one quest, with the AI verdict.
create table quests.submissions (
  id             uuid primary key default gen_random_uuid(),
  quest_id       uuid not null references quests.quests(id) on delete cascade,
  participant_id uuid not null references quests.participants(id) on delete cascade,
  video_path     text,
  frame_paths    text[] not null default '{}',
  duration_s     numeric(6,2),
  status         text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  ai_verdict     jsonb,
  ai_score       int check (ai_score between 0 and 100),
  reject_reason  text,
  points         int not null default 0,
  is_seed        boolean not null default false,
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz
);
create index submissions_quest_status_idx on quests.submissions (quest_id, status);
create index submissions_participant_idx on quests.submissions (participant_id);

-- Promo cuts the AI builds from approved clips; the crowd votes on them.
create table quests.promo_variants (
  id         uuid primary key default gen_random_uuid(),
  quest_id   uuid references quests.quests(id) on delete cascade,
  brand_id   uuid not null references quests.brands(id) on delete cascade,
  label      text not null,
  hook       text not null,
  caption    text,
  style      text not null default 'energic',
  clip_ids   uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index promo_variants_brand_idx on quests.promo_variants (brand_id);

create table quests.votes (
  id             uuid primary key default gen_random_uuid(),
  variant_id     uuid not null references quests.promo_variants(id) on delete cascade,
  participant_id uuid references quests.participants(id) on delete set null,
  liked          boolean not null default false,
  watch_ms       int not null default 0 check (watch_ms >= 0),
  created_at     timestamptz not null default now()
);
create index votes_variant_idx on quests.votes (variant_id);
create index votes_participant_idx on quests.votes (participant_id);

-- What points buy. Comes out of the sponsor's own stock.
create table quests.rewards (
  id          uuid primary key default gen_random_uuid(),
  brand_id    uuid references quests.brands(id) on delete cascade,
  title       text not null,
  cost_points int  not null check (cost_points > 0),
  emoji       text not null default '🎁',
  stock       int
);
create index rewards_brand_idx on quests.rewards (brand_id);

-- RLS on everywhere, no policies: anon/authenticated get nothing,
-- the server's service_role bypasses RLS.
alter table quests.brands         enable row level security;
alter table quests.quests         enable row level security;
alter table quests.participants   enable row level security;
alter table quests.submissions    enable row level security;
alter table quests.promo_variants enable row level security;
alter table quests.votes          enable row level security;
alter table quests.rewards        enable row level security;

grant all on all tables in schema quests to service_role;
