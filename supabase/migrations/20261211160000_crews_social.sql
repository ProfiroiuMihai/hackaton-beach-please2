-- Crews ("gașca"), friends made by tapping phones, 🔥 reactions on clips,
-- crew-size quests and the offline / AI pre-check fields on submissions.
-- Same rules as the first migration: only the server (service_role) touches these.

-- A group of friends who do quests together.
create table quests.crews (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  emoji       text not null default '🔥',
  color       text not null default '#00ff00',
  code        text not null unique,          -- invite code in the crew's QR / link
  created_by  uuid,
  is_seed     boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table quests.participants
  add column crew_id      uuid references quests.crews(id) on delete set null,
  add column code         text unique,           -- friend code in the person's QR / link
  add column status       text check (status in ('single', 'taken', 'complicated')),  -- null = not shown
  add column fav_artists  text[] not null default '{}',
  add column going        text[] not null default '{}',   -- sets they plan to see
  add column terms_at     timestamptz,                    -- accepted the content terms
  add column tracking     boolean not null default false; -- night map on
create index participants_crew_idx on quests.participants (crew_id);

alter table quests.crews
  add constraint crews_created_by_fkey foreign key (created_by) references quests.participants(id) on delete set null;

update quests.participants set code = upper(substr(md5(id::text), 1, 5)) where code is null;

-- Two people who met at the festival. Stored once per pair (a < b).
create table quests.friendships (
  a          uuid not null references quests.participants(id) on delete cascade,
  b          uuid not null references quests.participants(id) on delete cascade,
  how        text not null default 'tap' check (how in ('tap', 'qr', 'crew')),
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index friendships_b_idx on quests.friendships (b);

-- "Tap phones": both people press at the same moment, the server pairs the two presses.
create table quests.taps (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references quests.participants(id) on delete cascade,
  matched_with   uuid references quests.participants(id) on delete cascade,
  matched_at     timestamptz,
  created_at     timestamptz not null default now()
);
create index taps_open_idx on quests.taps (created_at) where matched_with is null;

-- 🔥 and friends on clips in the feed.
create table quests.reactions (
  submission_id  uuid not null references quests.submissions(id) on delete cascade,
  participant_id uuid not null references quests.participants(id) on delete cascade,
  emoji          text not null default '🔥',
  created_at     timestamptz not null default now(),
  primary key (submission_id, participant_id, emoji)
);
create index reactions_participant_idx on quests.reactions (participant_id);

-- Quests sized for a crew: Solo 1, Duo 2, Gașcă 3+, Trib 8+.
alter table quests.quests
  add column crew_min int not null default 1 check (crew_min between 1 and 50),
  add column tips     jsonb;                  -- AI tips ("cum iese bine"), cached

-- Who is in the clip (everyone tagged gets the points), whether it waited
-- offline on the phone, and the instant AI check done before sending.
-- Visibility: by the terms every clip goes to the festival feed and may be used by the
-- festival and its partners, until its owner deletes it. Showing it on the owner's
-- public profile is their choice.
alter table quests.submissions
  add column crew_id        uuid references quests.crews(id) on delete set null,
  add column people         uuid[] not null default '{}',
  add column filmed_offline boolean not null default false,
  add column precheck       jsonb,
  add column in_feed        boolean not null default true,
  add column on_profile     boolean not null default false,
  add column deleted_at     timestamptz;
create index submissions_people_idx on quests.submissions using gin (people);

-- Where someone walked during the night (phone GPS), for their night map and aftermovie.
create table quests.trail_points (
  id             bigint generated always as identity primary key,
  participant_id uuid not null references quests.participants(id) on delete cascade,
  lat            double precision not null,
  lng            double precision not null,
  zone           text,
  at             timestamptz not null default now()
);
create index trail_points_participant_idx on quests.trail_points (participant_id, at);

alter table quests.crews       enable row level security;
alter table quests.trail_points enable row level security;
alter table quests.friendships enable row level security;
alter table quests.taps        enable row level security;
alter table quests.reactions   enable row level security;

grant all on all tables in schema quests to service_role;
