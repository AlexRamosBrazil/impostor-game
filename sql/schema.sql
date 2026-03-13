create extension if not exists pgcrypto;

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  phase text not null default 'lobby',
  host_player_id uuid,
  settings jsonb not null default '{"enabledCategoryIds":[],"revealDurationSeconds":8,"discussionDurationSeconds":180,"votingDurationSeconds":45,"maxRounds":5,"impostorCount":1}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  nickname text not null,
  is_host boolean not null default false,
  is_connected boolean not null default true,
  is_eliminated boolean not null default false,
  created_at timestamptz not null default now()
);

alter table room_players
  add column if not exists is_eliminated boolean not null default false;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'rooms_host_player_id_fkey'
  ) then
    alter table rooms
      add constraint rooms_host_player_id_fkey
      foreign key (host_player_id) references room_players(id)
      on delete set null;
  end if;
end $$;

create table if not exists player_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references room_players(id) on delete cascade,
  session_token text not null unique,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table if not exists rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  round_number integer not null,
  phase text not null default 'reveal',
  category_id text not null,
  secret_word text not null,
  first_player_id uuid references room_players(id),
  reveal_ends_at timestamptz,
  discussion_ends_at timestamptz,
  voting_ends_at timestamptz,
  result_ends_at timestamptz,
  impostor_guess text,
  eliminated_player_id uuid references room_players(id),
  winner text,
  result_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (room_id, round_number)
);

alter table rounds add column if not exists reveal_ends_at timestamptz;
alter table rounds add column if not exists discussion_ends_at timestamptz;
alter table rounds add column if not exists voting_ends_at timestamptz;
alter table rounds add column if not exists result_ends_at timestamptz;
alter table rounds add column if not exists impostor_guess text;
alter table rounds add column if not exists eliminated_player_id uuid references room_players(id);
alter table rounds add column if not exists winner text;
alter table rounds add column if not exists result_payload jsonb not null default '{}'::jsonb;

create table if not exists round_roles (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  player_id uuid not null references room_players(id) on delete cascade,
  role text not null,
  category_id text not null,
  secret_word text,
  created_at timestamptz not null default now(),
  unique (round_id, player_id)
);

create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  voter_player_id uuid not null references room_players(id) on delete cascade,
  target_player_id uuid references room_players(id) on delete cascade,
  word_guess text,
  is_blank boolean not null default false,
  created_at timestamptz not null default now(),
  unique (round_id, voter_player_id)
);

alter table votes alter column target_player_id drop not null;
alter table votes add column if not exists word_guess text;
alter table votes add column if not exists is_blank boolean not null default false;

create table if not exists match_history (
  id uuid primary key default gen_random_uuid(),
  room_id uuid,
  room_code text not null,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  winner text,
  winner_reason text,
  total_rounds integer not null default 0,
  category_id text,
  secret_word text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists match_round_history (
  id uuid primary key default gen_random_uuid(),
  match_history_id uuid not null references match_history(id) on delete cascade,
  round_number integer not null,
  category_id text,
  secret_word text,
  eliminated_player_id uuid,
  winner text,
  vote_summary jsonb not null default '[]'::jsonb,
  impostor_guesses jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
