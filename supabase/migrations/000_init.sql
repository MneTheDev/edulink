-- ============================================================
-- EduLink Eswatini — Supabase Migration 000_init.sql
-- Run with: supabase db reset
-- ============================================================

begin;

-- ===============
-- Extensions
-- ===============
create extension if not exists pgcrypto;

-- ===============
-- Enums
-- ===============
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('student', 'parent', 'school_admin', 'gov_admin', 'system_admin');
  end if;

  if not exists (select 1 from pg_type where typname = 'application_status') then
    create type public.application_status as enum (
      'draft', 'submitted', 'under_review', 'accepted', 'rejected', 'waitlisted', 'withdrawn'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'interview_status') then
    create type public.interview_status as enum ('scheduled', 'completed', 'cancelled', 'no_show', 'rescheduled');
  end if;

  if not exists (select 1 from pg_type where typname = 'document_type') then
    create type public.document_type as enum ('transcript', 'identity_proof', 'birth_certificate', 'recommendation', 'other');
  end if;

  if not exists (select 1 from pg_type where typname = 'notification_type') then
    create type public.notification_type as enum (
      'application_update', 'interview_update', 'document_request',
      'offer_issued', 'deadline_reminder', 'system'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'gender_type') then
    create type public.gender_type as enum ('male', 'female', 'other', 'prefer_not_to_say');
  end if;

  if not exists (select 1 from pg_type where typname = 'school_type') then
    create type public.school_type as enum ('junior_secondary', 'senior_secondary', 'combined');
  end if;

  if not exists (select 1 from pg_type where typname = 'school_ownership') then
    create type public.school_ownership as enum ('government', 'mission', 'private');
  end if;
end $$;

-- ===============
-- Regions
-- ===============
create table if not exists public.regions (
  id   uuid primary key default gen_random_uuid(),
  name text not null,
  code varchar(10) not null unique,   -- HHO, MAN, SHI, LUB
  created_at timestamptz not null default now()
);

-- ===============
-- Academic Years
-- ===============
create table if not exists public.academic_years (
  id                uuid primary key default gen_random_uuid(),
  label             varchar(20) not null unique,   -- '2025', '2025/2026'
  application_open  date not null,
  application_close date not null,
  results_date      date,
  is_active         boolean not null default false,
  created_at        timestamptz not null default now(),
  constraint chk_ay_dates check (application_open < application_close)
);

-- Only one academic year active at a time
create unique index if not exists uidx_academic_years_active
  on public.academic_years (is_active)
  where is_active = true;

-- ===============
-- Profiles  (mirrors auth.users 1-to-1)
-- ===============
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       public.user_role not null default 'student',
  full_name  text,
  phone      varchar(20),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ===============
-- Schools
-- ===============
create table if not exists public.schools (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  code             varchar(20) not null unique,
  region_id        uuid references public.regions(id),
  type             public.school_type not null default 'senior_secondary',
  ownership        public.school_ownership not null default 'government',
  email            varchar(254),
  phone            varchar(20),
  physical_address text,
  is_boarding      boolean not null default false,
  capacity_default integer not null default 100 check (capacity_default > 0),
  principal_name   text,
  gps_lat          numeric(9, 6),
  gps_lng          numeric(9, 6),
  created_at       timestamptz not null default now(),
  deleted_at       timestamptz   -- soft delete
);

-- ===============
-- School Capacities (per year)
-- ===============
create table if not exists public.school_capacities (
  id               uuid primary key default gen_random_uuid(),
  school_id        uuid not null references public.schools(id) on delete cascade,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  total_capacity   integer not null check (total_capacity > 0),
  reserved_seats   integer not null default 0,
  filled_seats     integer not null default 0,
  updated_at       timestamptz not null default now(),
  unique (school_id, academic_year_id),
  constraint chk_sc_filled check (filled_seats <= total_capacity)
);

-- ===============
-- School Admins (membership)
-- ===============
create table if not exists public.school_admins (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references public.schools(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (school_id, user_id)
);

-- ===============
-- Students  (extended profile for applicants)
-- ===============
create table if not exists public.students (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid unique references public.profiles(id) on delete set null,
  first_name      text,
  last_name       text,
  date_of_birth   date,
  national_id     varchar(20) unique,
  gender          public.gender_type,
  region_id       uuid references public.regions(id),
  address         text,
  city            text,
  primary_school  text,
  grade7_year     smallint,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ===============
-- Parents / Guardians
-- ===============
create table if not exists public.parents (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid unique references public.profiles(id) on delete set null,
  full_name    text,
  relationship text,   -- Mother, Father, Guardian, etc.
  phone        varchar(20),
  email        varchar(254),
  occupation   text,
  national_id  varchar(20),
  created_at   timestamptz not null default now()
);

-- ===============
-- Parent–Student relationships
-- ===============
create table if not exists public.parent_student_relationships (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid not null references public.parents(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (parent_id, student_id)
);

-- ===============
-- Applications
-- ===============
create table if not exists public.applications (
  id                  uuid primary key default gen_random_uuid(),
  student_id          uuid not null references public.students(id) on delete restrict,
  academic_year_id    uuid not null references public.academic_years(id) on delete restrict,
  status              public.application_status not null default 'draft',
  submitted_at        timestamptz,
  reviewed_at         timestamptz,
  reviewed_by_user_id uuid references auth.users(id) on delete set null,
  rejection_reason    text,
  notes               text,
  created_by_user_id  uuid not null references auth.users(id) on delete restrict,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- One application per student per academic year
  unique (student_id, academic_year_id)
);

create index if not exists applications_student_id_idx on public.applications(student_id);
create index if not exists applications_year_id_idx    on public.applications(academic_year_id);
create index if not exists applications_status_idx     on public.applications(status);

-- ===============
-- Application Preferences (ranked school choices)
-- ===============
create table if not exists public.application_preferences (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null references public.applications(id) on delete cascade,
  school_id       uuid not null references public.schools(id) on delete restrict,
  preference_rank smallint not null check (preference_rank between 1 and 5),
  outcome         text not null default 'pending'
                  check (outcome in ('pending','offered','accepted','rejected','waitlisted','withdrawn')),
  decided_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (application_id, school_id),
  unique (application_id, preference_rank)
);

create index if not exists prefs_application_idx on public.application_preferences(application_id);
create index if not exists prefs_school_idx      on public.application_preferences(school_id);

-- ===============
-- Interviews
-- ===============
create table if not exists public.interviews (
  id               uuid primary key default gen_random_uuid(),
  application_id   uuid not null unique references public.applications(id) on delete cascade,
  school_id        uuid not null references public.schools(id) on delete restrict,
  student_id       uuid not null references public.students(id) on delete cascade,
  interviewer_id   uuid references auth.users(id) on delete set null,
  scheduled_at     timestamptz not null,
  duration_minutes smallint not null default 30,
  location         text,
  status           public.interview_status not null default 'scheduled',
  outcome_notes    text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists interviews_school_id_idx   on public.interviews(school_id);
create index if not exists interviews_student_id_idx  on public.interviews(student_id);
create index if not exists interviews_status_idx      on public.interviews(status);

-- ===============
-- Documents
-- ===============
create table if not exists public.documents (
  id                  uuid primary key default gen_random_uuid(),
  application_id      uuid not null references public.applications(id) on delete cascade,
  student_id          uuid not null references public.students(id) on delete cascade,
  school_id           uuid not null references public.schools(id) on delete restrict,
  document_type       public.document_type not null,
  file_path           text not null,       -- storage.objects name (S3 key)
  file_name           text,
  file_size_bytes     bigint,
  mime_type           text,
  status              text not null default 'uploaded'
                      check (status in ('uploaded', 'verified', 'rejected')),
  verified_by_user_id uuid references auth.users(id) on delete set null,
  verified_at         timestamptz,
  rejection_note      text,
  uploaded_by_user_id uuid not null references auth.users(id) on delete restrict,
  uploaded_at         timestamptz not null default now(),
  unique (application_id, document_type)   -- one doc per type per application
);

create index if not exists documents_application_id_idx on public.documents(application_id);
create index if not exists documents_student_id_idx     on public.documents(student_id);

-- ===============
-- Notifications
-- ===============
create table if not exists public.notifications (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  notification_type public.notification_type not null,
  title             text not null,
  message           text,
  channel           text not null default 'in_app'
                    check (channel in ('in_app', 'sms', 'email')),
  status            text not null default 'pending'
                    check (status in ('pending', 'sent', 'delivered', 'failed', 'read')),
  provider_id       text,   -- Twilio SID / SES MessageId
  read_at           timestamptz,
  sent_at           timestamptz,
  created_at        timestamptz not null default now()
);

create index if not exists notifications_user_id_idx on public.notifications(user_id);
create index if not exists notifications_status_idx
  on public.notifications(status, created_at)
  where status = 'pending';

-- ===============
-- Audit Logs  (append-only)
-- ===============
create table if not exists public.audit_logs (
  id            uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  school_id     uuid references public.schools(id) on delete set null,
  action        text not null,
  entity_type   text,
  entity_id     uuid,
  before_data   jsonb,
  after_data    jsonb,
  metadata      jsonb not null default '{}'::jsonb,
  ip_address    inet,
  created_at    timestamptz not null default now()
);

create index if not exists audit_logs_actor_idx  on public.audit_logs(actor_user_id);
create index if not exists audit_logs_school_idx on public.audit_logs(school_id);
create index if not exists audit_logs_entity_idx on public.audit_logs(entity_type, entity_id);
create index if not exists audit_logs_time_brin  on public.audit_logs using brin(created_at);

-- ===============
-- updated_at triggers
-- ===============
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'students', 'schools', 'applications',
    'application_preferences', 'interviews', 'school_capacities'
  ] loop
    execute format(
      'drop trigger if exists trg_%I_updated_at on public.%I;
       create trigger trg_%I_updated_at
       before update on public.%I
       for each row execute function public.set_updated_at()',
      t, t, t, t
    );
  end loop;
end;
$$;

-- ===============
-- Seat count trigger
-- ===============
create or replace function public.fn_manage_seat_count()
returns trigger language plpgsql as $$
declare v_year_id uuid;
begin
  select academic_year_id into v_year_id
  from public.applications
  where id = coalesce(new.application_id, old.application_id);

  if tg_op = 'UPDATE' then
    if old.outcome = 'accepted' and new.outcome <> 'accepted' then
      update public.school_capacities
      set filled_seats = greatest(filled_seats - 1, 0)
      where school_id = old.school_id and academic_year_id = v_year_id;
    end if;
    if new.outcome = 'accepted' and old.outcome <> 'accepted' then
      update public.school_capacities
      set filled_seats = filled_seats + 1
      where school_id = new.school_id and academic_year_id = v_year_id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_preference_seat_count on public.application_preferences;
create trigger trg_preference_seat_count
after update on public.application_preferences
for each row
when (old.outcome is distinct from new.outcome)
execute function public.fn_manage_seat_count();

-- ===============
-- RLS helper functions
-- ===============
create or replace function public.is_school_admin(p_school_id uuid)
returns boolean language sql stable as $$
  select exists (
    select 1 from public.school_admins sa
    where sa.school_id = p_school_id and sa.user_id = auth.uid()
  );
$$;

create or replace function public.my_student_id()
returns uuid language sql stable as $$
  select id from public.students where profile_id = auth.uid() limit 1;
$$;

create or replace function public.my_role()
returns public.user_role language sql stable as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ===============
-- Enable RLS
-- ===============
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'students', 'parents', 'parent_student_relationships',
    'schools', 'school_admins', 'school_capacities',
    'applications', 'application_preferences',
    'interviews', 'documents', 'notifications', 'audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- ===============
-- RLS Policies
-- ===============

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select
  using (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert
  with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- regions: readable by all authenticated
drop policy if exists "regions_select_auth" on public.regions;
create policy "regions_select_auth" on public.regions for select
  using (auth.uid() is not null);

-- schools: readable by all authenticated; writable by system_admin only
drop policy if exists "schools_select_auth" on public.schools;
create policy "schools_select_auth" on public.schools for select
  using (auth.uid() is not null and deleted_at is null);

-- school_capacities: readable by authenticated
drop policy if exists "sc_select_auth" on public.school_capacities;
create policy "sc_select_auth" on public.school_capacities for select
  using (auth.uid() is not null);

-- school_admins
drop policy if exists "school_admins_select" on public.school_admins;
create policy "school_admins_select" on public.school_admins for select
  using (is_school_admin(school_id) or user_id = auth.uid());

-- students: own row or school_admin of their school
drop policy if exists "students_select_own" on public.students;
create policy "students_select_own" on public.students for select
  using (profile_id = auth.uid());

drop policy if exists "students_insert_own" on public.students;
create policy "students_insert_own" on public.students for insert
  with check (profile_id = auth.uid());

drop policy if exists "students_update_own" on public.students;
create policy "students_update_own" on public.students for update
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- parents
drop policy if exists "parents_select_own" on public.parents;
create policy "parents_select_own" on public.parents for select
  using (profile_id = auth.uid());

drop policy if exists "parents_insert_own" on public.parents;
create policy "parents_insert_own" on public.parents for insert
  with check (profile_id = auth.uid());

drop policy if exists "parents_update_own" on public.parents;
create policy "parents_update_own" on public.parents for update
  using (profile_id = auth.uid());

-- parent_student_relationships
drop policy if exists "psr_select_own" on public.parent_student_relationships;
create policy "psr_select_own" on public.parent_student_relationships for select
  using (
    exists (select 1 from public.parents p where p.id = parent_id and p.profile_id = auth.uid())
    or
    exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid())
  );

-- applications
drop policy if exists "applications_select" on public.applications;
create policy "applications_select" on public.applications for select
  using (
    auth.uid() is not null and (
      is_school_admin((select school_id from public.application_preferences
                       where application_id = id limit 1))
      or created_by_user_id = auth.uid()
      or exists (
        select 1 from public.students s
        where s.id = student_id and s.profile_id = auth.uid()
      )
      or exists (
        select 1 from public.parents p
        join public.parent_student_relationships psr on psr.parent_id = p.id
        where p.profile_id = auth.uid() and psr.student_id = student_id
      )
      or my_role() = 'gov_admin'
    )
  );

drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own" on public.applications for insert
  with check (auth.uid() is not null and created_by_user_id = auth.uid());

drop policy if exists "applications_update_own" on public.applications;
create policy "applications_update_own" on public.applications for update
  using (auth.uid() is not null and created_by_user_id = auth.uid() and status = 'draft');

-- application_preferences
drop policy if exists "prefs_select" on public.application_preferences;
create policy "prefs_select" on public.application_preferences for select
  using (
    exists (
      select 1 from public.applications a
      where a.id = application_id and (
        a.created_by_user_id = auth.uid()
        or is_school_admin(school_id)
        or my_role() = 'gov_admin'
      )
    )
  );

drop policy if exists "prefs_insert_own" on public.application_preferences;
create policy "prefs_insert_own" on public.application_preferences for insert
  with check (
    exists (
      select 1 from public.applications a
      where a.id = application_id and a.created_by_user_id = auth.uid() and a.status = 'draft'
    )
  );

-- interviews
drop policy if exists "interviews_select" on public.interviews;
create policy "interviews_select" on public.interviews for select
  using (
    auth.uid() is not null and (
      is_school_admin(school_id)
      or exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid())
      or my_role() = 'gov_admin'
    )
  );

-- documents
drop policy if exists "documents_select" on public.documents;
create policy "documents_select" on public.documents for select
  using (
    auth.uid() is not null and (
      is_school_admin(school_id)
      or uploaded_by_user_id = auth.uid()
      or exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid())
    )
  );

drop policy if exists "documents_insert_own" on public.documents;
create policy "documents_insert_own" on public.documents for insert
  with check (auth.uid() is not null and uploaded_by_user_id = auth.uid());

-- notifications: own rows only
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications for update
  using (user_id = auth.uid());

-- audit_logs: gov_admin/system_admin can read; nobody can write directly
drop policy if exists "audit_logs_select_admin" on public.audit_logs;
create policy "audit_logs_select_admin" on public.audit_logs for select
  using (my_role() in ('gov_admin', 'system_admin'));

drop policy if exists "audit_logs_insert_none" on public.audit_logs;
create policy "audit_logs_insert_none" on public.audit_logs for insert
  with check (false);   -- Edge Functions use service role to bypass RLS

-- ===============
-- Storage bucket
-- ===============
do $$
begin
  if not exists (select 1 from storage.buckets where id = 'student-documents') then
    insert into storage.buckets (id, name, public)
    values ('student-documents', 'student-documents', false);
  end if;
end $$;

drop policy if exists "storage_select_guard" on storage.objects;
create policy "storage_select_guard" on storage.objects for select
  using (
    exists (
      select 1 from public.documents d
      where d.file_path = storage.objects.name
        and (
          is_school_admin(d.school_id)
          or d.uploaded_by_user_id = auth.uid()
        )
    )
  );

drop policy if exists "storage_insert_auth" on storage.objects;
create policy "storage_insert_auth" on storage.objects for insert
  with check (auth.uid() is not null);

-- ===============
-- Seed reference data
-- ===============
insert into public.regions (name, code) values
  ('Hhohho', 'HHO'), ('Manzini', 'MAN'), ('Shiselweni', 'SHI'), ('Lubombo', 'LUB')
on conflict (code) do nothing;

insert into public.academic_years (label, application_open, application_close, results_date, is_active)
values ('2025', '2025-01-15', '2025-03-31', '2025-05-30', true)
on conflict (label) do nothing;

commit;
