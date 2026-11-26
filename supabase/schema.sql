-- Run in Supabase SQL editor

create extension if not exists pgcrypto;

create table if not exists participants (
  id bigserial primary key,
  nik text not null unique,
  name text not null,
  password_hash text not null,
  role text not null default 'participant' check (role in ('participant','admin')),
  created_at timestamptz not null default now()
);

create table if not exists question_banks (
  id text primary key,
  label text not null,
  description text not null default ''
);

create table if not exists questions (
  id bigserial primary key,
  bank_id text not null references question_banks(id) on delete cascade,
  question_no int not null,
  cluster text not null default '',
  unit text not null default '',
  question text not null,
  options jsonb not null,
  correct_answer text not null check (correct_answer in ('A','B','C','D')),
  unique (bank_id, question_no)
);

create table if not exists app_settings (
  id int primary key default 1 check (id = 1),
  pre_enabled boolean not null default false,
  pre_start_at timestamptz,
  pre_end_at timestamptz,
  pre_bank_id text not null default 'business_english' references question_banks(id),
  pre_shuffle boolean not null default false,
  post_enabled boolean not null default false,
  post_start_at timestamptz,
  post_end_at timestamptz,
  post_bank_id text not null default 'business_english' references question_banks(id),
  post_shuffle boolean not null default false
);

create table if not exists results (
  id bigserial primary key,
  participant_id bigint not null references participants(id) on delete cascade,
  test_type text not null check (test_type in ('pre_test','post_test')),
  score int not null check (score between 0 and 100),
  question_bank_id text not null references question_banks(id),
  completed_at timestamptz not null default now(),
  unique (participant_id, test_type)
);

create table if not exists answers (
  id bigserial primary key,
  result_id bigint not null references results(id) on delete cascade,
  question_no int not null,
  chosen text not null check (chosen in ('A','B','C','D')),
  unique (result_id, question_no)
);

create table if not exists repeat_permissions (
  participant_id bigint not null references participants(id) on delete cascade,
  test_type text not null check (test_type in ('pre_test','post_test')),
  allowed boolean not null default false,
  primary key (participant_id, test_type)
);

-- RLS: deny anon; server uses service role key.
alter table participants enable row level security;
alter table question_banks enable row level security;
alter table questions enable row level security;
alter table app_settings enable row level security;
alter table results enable row level security;
alter table answers enable row level security;
alter table repeat_permissions enable row level security;

-- No anon policies. Service role bypasses RLS.

-- Auth helper (opsi B): verify username/password server-side via service role.
create or replace function verify_login(p_nik text, p_password text)
returns table(id bigint, nik text, name text, role text)
language sql security definer as $$
  select p.id, p.nik, p.name, p.role
  from participants p
  where p.nik = p_nik and p.password_hash = crypt(p_password, p.password_hash)
  limit 1;
$$;
