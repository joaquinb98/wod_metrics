-- Task 3: initial schema baseline (enum + tables).
-- Foreign keys and indexes are intentionally added in 0002.

create extension if not exists pgcrypto;

create type exercise_category as enum ('weightlifting', 'gym', 'gymnastics');

create table if not exists exercise (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category exercise_category not null,
  created_at timestamptz not null default now()
);

create table if not exists "session" (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null,
  date date not null,
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists "set" (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  reps integer not null,
  weight double precision,
  created_at timestamptz not null default now()
);

create table if not exists pr_log (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null,
  session_id uuid not null,
  rm_value double precision not null,
  detected_at timestamptz not null default now()
);
