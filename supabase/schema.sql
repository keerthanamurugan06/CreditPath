-- DegreePath shared account and curriculum database.
-- Run in the Supabase SQL Editor for this project.

create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(name) between 2 and 100),
  registration_number text not null,
  department text not null,
  approval_status text not null default 'approved' check (approval_status in ('pending','approved','rejected')),
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now(),
  constraint student_profiles_register_number_unique unique (registration_number)
);

create table if not exists public.curricula (
  id uuid primary key default gen_random_uuid(),
  department text not null,
  version text not null,
  category_requirements jsonb not null default '[]'::jsonb,
  courses jsonb not null default '[]'::jsonb,
  source text not null default '',
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists curricula_department_published_idx on public.curricula (department, is_published, updated_at desc);

create table if not exists public.student_progress (
  user_id uuid not null references public.student_profiles(user_id) on delete cascade,
  curriculum_id uuid not null references public.curricula(id) on delete cascade,
  courses jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, curriculum_id)
);

-- Remove the old manual account-approval gate for existing student accounts.
alter table public.student_profiles alter column approval_status set default 'approved';
update public.student_profiles set approval_status = 'approved' where approval_status = 'pending';

create table if not exists public.open_elective_catalog (
  id uuid primary key default gen_random_uuid(),
  course_list jsonb not null default '[]'::jsonb,
  source text not null default '',
  updated_at timestamptz not null default now()
);

-- All reads/writes go through the Vercel API. The browser's publishable key
-- cannot read these tables directly. The server secret bypasses these policies.
alter table public.student_profiles enable row level security;
alter table public.curricula enable row level security;
alter table public.student_progress enable row level security;
alter table public.open_elective_catalog enable row level security;

revoke all on public.student_profiles, public.curricula, public.student_progress, public.open_elective_catalog from anon, authenticated;

-- The Vercel API uses the server-side Supabase secret key, which maps to
-- service_role. Grant that role table access explicitly because automatic
-- table exposure may be disabled in the Supabase project settings.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.student_profiles,
  public.curricula,
  public.student_progress,
  public.open_elective_catalog
to service_role;

drop policy if exists "No direct browser access to student_profiles" on public.student_profiles;
drop policy if exists "No direct browser access to curricula" on public.curricula;
drop policy if exists "No direct browser access to student_progress" on public.student_progress;
drop policy if exists "No direct browser access to open_elective_catalog" on public.open_elective_catalog;

-- Bootstrap your first admin only after creating an account from the site:
-- 1. Find that user_id in Authentication > Users.
-- 2. Replace the UUID below and run this statement.
-- update public.student_profiles set role='admin', approval_status='approved' where user_id='REPLACE-WITH-USER-UUID';
