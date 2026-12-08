-- Vallinate | KitchenIQ — apply ALL in Supabase SQL Editor (one paste)
-- Project: ocotuppqmlxicgnuhekw
-- After this succeeds: Auth → Users → create the two accounts.


-- ========== 20241207000001_extensions.sql ==========

-- Vallinate | KitchenIQ Command Centre — extensions
-- Safe to re-run: IF NOT EXISTS throughout.

create schema if not exists extensions;

create extension if not exists "pgcrypto" with schema extensions;

-- pgvector (optional on some local installs; required for document_chunks.embedding)
do $$
begin
  create extension if not exists "vector" with schema extensions;
exception
  when undefined_file then
    raise notice 'pgvector extension not available on this Postgres build; document_chunks.embedding will require pgvector before use';
  when insufficient_privilege then
    raise notice 'insufficient privilege to create pgvector; enable via Supabase dashboard if needed';
end
$$;

-- updated_at helper (used by triggers in schema migration)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

comment on function public.set_updated_at() is 'Sets NEW.updated_at to current UTC timestamp before UPDATE';

-- ========== 20241207000002_schema.sql ==========

-- Vallinate | KitchenIQ Command Centre — core schema

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.organisation_role as enum (
  'owner',
  'administrator',
  'academic_advisor',
  'research_contributor',
  'intern',
  'viewer'
);

create type public.knowledge_status as enum (
  'confirmed_direction',
  'proposed',
  'under_validation',
  'historical_decision',
  'hypothesis',
  'superseded',
  'imported_context'
);

create type public.decision_status as enum (
  'proposed',
  'under_review',
  'approved',
  'rejected',
  'superseded'
);

create type public.experiment_status as enum (
  'planned',
  'in_progress',
  'completed',
  'abandoned'
);

create type public.task_status as enum (
  'todo',
  'in_progress',
  'blocked',
  'done',
  'cancelled'
);

create type public.invitation_status as enum (
  'pending',
  'accepted',
  'revoked',
  'expired'
);

create type public.message_role as enum (
  'user',
  'assistant',
  'system',
  'tool'
);

create type public.notification_kind as enum (
  'invitation',
  'mention',
  'task_assigned',
  'decision_review',
  'experiment_update',
  'milestone',
  'system'
);

-- ---------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index profiles_email_idx on public.profiles (email) where deleted_at is null;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Organisations & membership
-- ---------------------------------------------------------------------------

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint organisations_slug_unique unique (slug)
);

create index organisations_slug_idx on public.organisations (slug) where deleted_at is null;

create trigger organisations_set_updated_at
  before update on public.organisations
  for each row execute function public.set_updated_at();

create table public.organisation_members (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.organisation_role not null default 'viewer',
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint organisation_members_org_user_unique unique (organisation_id, user_id)
);

create index organisation_members_org_idx on public.organisation_members (organisation_id)
  where deleted_at is null;
create index organisation_members_user_idx on public.organisation_members (user_id)
  where deleted_at is null;

create trigger organisation_members_set_updated_at
  before update on public.organisation_members
  for each row execute function public.set_updated_at();

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  email text not null,
  role public.organisation_role not null default 'viewer',
  invited_by uuid references public.profiles (id) on delete set null,
  status public.invitation_status not null default 'pending',
  token_hash text,
  expires_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index invitations_org_email_idx on public.invitations (organisation_id, email);
create index invitations_status_idx on public.invitations (status) where status = 'pending';

create trigger invitations_set_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint projects_org_slug_unique unique (organisation_id, slug)
);

create index projects_organisation_idx on public.projects (organisation_id) where deleted_at is null;

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.organisation_role,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint project_members_project_user_unique unique (project_id, user_id)
);

create index project_members_project_idx on public.project_members (project_id) where deleted_at is null;
create index project_members_user_idx on public.project_members (user_id) where deleted_at is null;

create trigger project_members_set_updated_at
  before update on public.project_members
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Knowledge
-- ---------------------------------------------------------------------------

create table public.knowledge_records (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  summary text,
  body text,
  status public.knowledge_status not null default 'proposed',
  confidential boolean not null default false,
  tags text[] not null default '{}',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index knowledge_records_project_idx on public.knowledge_records (project_id) where deleted_at is null;
create index knowledge_records_status_idx on public.knowledge_records (status);

create trigger knowledge_records_set_updated_at
  before update on public.knowledge_records
  for each row execute function public.set_updated_at();

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  knowledge_record_id uuid not null references public.knowledge_records (id) on delete cascade,
  label text not null,
  source_type text not null default 'reference',
  url text,
  citation text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default timezone('utc', now())
);

create index knowledge_sources_record_idx on public.knowledge_sources (knowledge_record_id);

-- ---------------------------------------------------------------------------
-- Documents & embeddings
-- ---------------------------------------------------------------------------

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  storage_bucket text not null default 'documents',
  storage_path text not null,
  mime_type text,
  byte_size bigint,
  confidential boolean not null default false,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint documents_bucket_path_unique unique (storage_bucket, storage_path)
);

create index documents_project_idx on public.documents (project_id) where deleted_at is null;

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  embedding extensions.vector(1536),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  constraint document_chunks_document_index_unique unique (document_id, chunk_index)
);

create index document_chunks_document_idx on public.document_chunks (document_id);

-- IVFFlat/HNSW index optional after data load:
-- create index document_chunks_embedding_idx on public.document_chunks
--   using hnsw (embedding extensions.vector_cosine_ops);

-- ---------------------------------------------------------------------------
-- Conversations & prompts
-- ---------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index conversations_project_user_idx on public.conversations (project_id, user_id)
  where deleted_at is null;

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role public.message_role not null,
  content text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default timezone('utc', now())
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint prompts_project_name_unique unique (project_id, name)
);

create trigger prompts_set_updated_at
  before update on public.prompts
  for each row execute function public.set_updated_at();

create table public.prompt_versions (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references public.prompts (id) on delete cascade,
  version integer not null,
  content text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint prompt_versions_prompt_version_unique unique (prompt_id, version)
);

create index prompt_versions_prompt_idx on public.prompt_versions (prompt_id, version desc);

-- ---------------------------------------------------------------------------
-- Research & architecture
-- ---------------------------------------------------------------------------

create table public.research_topics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  status public.knowledge_status not null default 'proposed',
  confidential boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index research_topics_project_idx on public.research_topics (project_id) where deleted_at is null;

create trigger research_topics_set_updated_at
  before update on public.research_topics
  for each row execute function public.set_updated_at();

create table public.architecture_components (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  parent_id uuid references public.architecture_components (id) on delete set null,
  name text not null,
  component_type text not null default 'subsystem',
  description text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index architecture_components_project_idx on public.architecture_components (project_id)
  where deleted_at is null;
create index architecture_components_parent_idx on public.architecture_components (parent_id)
  where deleted_at is null;

create trigger architecture_components_set_updated_at
  before update on public.architecture_components
  for each row execute function public.set_updated_at();

create table public.architecture_decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  component_id uuid references public.architecture_components (id) on delete set null,
  decision_id uuid,
  adr_number integer,
  title text not null,
  context text,
  decision_text text,
  consequences text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index architecture_decisions_project_idx on public.architecture_decisions (project_id)
  where deleted_at is null;

create trigger architecture_decisions_set_updated_at
  before update on public.architecture_decisions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Decisions (governance)
-- ---------------------------------------------------------------------------

create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  rationale text,
  status public.decision_status not null default 'proposed',
  confidential boolean not null default false,
  approved_at timestamptz,
  approved_by uuid references public.profiles (id) on delete set null,
  superseded_by_id uuid references public.decisions (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index decisions_project_status_idx on public.decisions (project_id, status) where deleted_at is null;

create trigger decisions_set_updated_at
  before update on public.decisions
  for each row execute function public.set_updated_at();

alter table public.architecture_decisions
  add constraint architecture_decisions_decision_fk
  foreign key (decision_id) references public.decisions (id) on delete set null;

create or replace function public.prevent_approved_decision_regression()
returns trigger
language plpgsql
as $$
begin
  if old.status = 'approved'
     and new.status is distinct from old.status
     and new.status <> 'superseded'::public.decision_status
  then
    raise exception 'Approved decisions may only transition to superseded (attempted: %)', new.status;
  end if;
  return new;
end;
$$;

create trigger decisions_prevent_approved_regression
  before update of status on public.decisions
  for each row execute function public.prevent_approved_decision_regression();

-- ---------------------------------------------------------------------------
-- Experiments & tasks
-- ---------------------------------------------------------------------------

create table public.experiments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  research_topic_id uuid references public.research_topics (id) on delete set null,
  title text not null,
  hypothesis text,
  status public.experiment_status not null default 'planned',
  confidential boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index experiments_project_status_idx on public.experiments (project_id, status) where deleted_at is null;

create trigger experiments_set_updated_at
  before update on public.experiments
  for each row execute function public.set_updated_at();

create table public.experiment_results (
  id uuid primary key default gen_random_uuid(),
  experiment_id uuid not null references public.experiments (id) on delete cascade,
  summary text not null,
  data jsonb not null default '{}',
  recorded_at timestamptz not null default timezone('utc', now()),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index experiment_results_experiment_idx on public.experiment_results (experiment_id, recorded_at desc);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  target_date date,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index milestones_project_idx on public.milestones (project_id) where deleted_at is null;

create trigger milestones_set_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  milestone_id uuid references public.milestones (id) on delete set null,
  assignee_id uuid references public.profiles (id) on delete set null,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  confidential boolean not null default false,
  due_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index tasks_project_status_idx on public.tasks (project_id, status) where deleted_at is null;
create index tasks_assignee_idx on public.tasks (assignee_id) where deleted_at is null;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Comments, notifications, audit
-- ---------------------------------------------------------------------------

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  body text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index comments_entity_idx on public.comments (entity_type, entity_id) where deleted_at is null;
create index comments_project_idx on public.comments (project_id) where deleted_at is null;

create trigger comments_set_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  kind public.notification_kind not null,
  title text not null,
  body text,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index notifications_user_unread_idx on public.notifications (user_id, created_at desc)
  where read_at is null;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default timezone('utc', now())
);

create index audit_logs_org_created_idx on public.audit_logs (organisation_id, created_at desc);
create index audit_logs_project_created_idx on public.audit_logs (project_id, created_at desc);

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs are append-only';
end;
$$;

create trigger audit_logs_no_update
  before update on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

create trigger audit_logs_no_delete
  before delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------------------------------------------------------------------------
-- Auth hook: create profile on signup
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update set
    email = excluded.email,
    updated_at = timezone('utc', now());
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ========== 20241207000003_rls.sql ==========

-- Vallinate | KitchenIQ Command Centre — Row Level Security

-- ---------------------------------------------------------------------------
-- Membership helpers (security definer, stable)
-- ---------------------------------------------------------------------------

create or replace function public.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organisation_members om
    where om.organisation_id = p_org_id
      and om.user_id = auth.uid()
      and om.active
      and om.deleted_at is null
  );
$$;

create or replace function public.org_role(p_org_id uuid)
returns public.organisation_role
language sql
stable
security definer
set search_path = public
as $$
  select om.role
  from public.organisation_members om
  where om.organisation_id = p_org_id
    and om.user_id = auth.uid()
    and om.active
    and om.deleted_at is null
  limit 1;
$$;

create or replace function public.is_org_admin(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.org_role(p_org_id) in ('owner', 'administrator'), false);
$$;

create or replace function public.project_org_id(p_project_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.organisation_id
  from public.projects p
  where p.id = p_project_id
    and p.deleted_at is null
  limit 1;
$$;

create or replace function public.is_project_accessible(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_org_member(public.project_org_id(p_project_id))
    or exists (
      select 1
      from public.project_members pm
      where pm.project_id = p_project_id
        and pm.user_id = auth.uid()
        and pm.deleted_at is null
    );
$$;

create or replace function public.effective_project_role(p_project_id uuid)
returns public.organisation_role
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select pm.role
      from public.project_members pm
      where pm.project_id = p_project_id
        and pm.user_id = auth.uid()
        and pm.deleted_at is null
        and pm.role is not null
    ),
    public.org_role(public.project_org_id(p_project_id))
  );
$$;

create or replace function public.can_read_confidential(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.effective_project_role(p_project_id) not in ('intern', 'viewer'),
    false
  );
$$;

create or replace function public.can_write_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.effective_project_role(p_project_id) in (
      'owner',
      'administrator',
      'academic_advisor',
      'research_contributor',
      'intern'
    ),
    false
  );
$$;

create or replace function public.is_viewer_only(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.effective_project_role(p_project_id) = 'viewer', false);
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS on all private tables
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.organisations enable row level security;
alter table public.organisation_members enable row level security;
alter table public.invitations enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.knowledge_records enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.prompts enable row level security;
alter table public.prompt_versions enable row level security;
alter table public.research_topics enable row level security;
alter table public.architecture_components enable row level security;
alter table public.architecture_decisions enable row level security;
alter table public.decisions enable row level security;
alter table public.experiments enable row level security;
alter table public.experiment_results enable row level security;
alter table public.tasks enable row level security;
alter table public.milestones enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create policy profiles_select_self_or_org
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.organisation_members om_self
      join public.organisation_members om_other
        on om_other.organisation_id = om_self.organisation_id
      where om_self.user_id = auth.uid()
        and om_other.user_id = profiles.id
        and om_self.deleted_at is null
        and om_other.deleted_at is null
        and om_self.active
        and om_other.active
    )
  );

create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- organisations
-- ---------------------------------------------------------------------------

create policy organisations_select_members
  on public.organisations for select
  to authenticated
  using (public.is_org_member(id) and deleted_at is null);

create policy organisations_insert_authenticated
  on public.organisations for insert
  to authenticated
  with check (true);

create policy organisations_update_admin
  on public.organisations for update
  to authenticated
  using (public.is_org_admin(id))
  with check (public.is_org_admin(id));

-- ---------------------------------------------------------------------------
-- organisation_members
-- ---------------------------------------------------------------------------

create policy org_members_select
  on public.organisation_members for select
  to authenticated
  using (public.is_org_member(organisation_id) and deleted_at is null);

create policy org_members_insert_admin
  on public.organisation_members for insert
  to authenticated
  with check (public.is_org_admin(organisation_id));

create policy org_members_update_admin
  on public.organisation_members for update
  to authenticated
  using (public.is_org_admin(organisation_id))
  with check (public.is_org_admin(organisation_id));

create policy org_members_delete_admin
  on public.organisation_members for delete
  to authenticated
  using (public.is_org_admin(organisation_id));

-- ---------------------------------------------------------------------------
-- invitations (owner/admin only)
-- ---------------------------------------------------------------------------

create policy invitations_select_admin
  on public.invitations for select
  to authenticated
  using (public.is_org_admin(organisation_id));

create policy invitations_insert_admin
  on public.invitations for insert
  to authenticated
  with check (public.is_org_admin(organisation_id));

create policy invitations_update_admin
  on public.invitations for update
  to authenticated
  using (public.is_org_admin(organisation_id))
  with check (public.is_org_admin(organisation_id));

create policy invitations_delete_admin
  on public.invitations for delete
  to authenticated
  using (public.is_org_admin(organisation_id));

-- ---------------------------------------------------------------------------
-- projects & project_members
-- ---------------------------------------------------------------------------

create policy projects_select
  on public.projects for select
  to authenticated
  using (public.is_project_accessible(id) and deleted_at is null);

create policy projects_insert_admin
  on public.projects for insert
  to authenticated
  with check (public.is_org_admin(organisation_id));

create policy projects_update_admin
  on public.projects for update
  to authenticated
  using (public.is_org_admin(organisation_id))
  with check (public.is_org_admin(organisation_id));

create policy project_members_select
  on public.project_members for select
  to authenticated
  using (public.is_project_accessible(project_id) and deleted_at is null);

create policy project_members_mutate_admin
  on public.project_members for all
  to authenticated
  using (public.is_org_admin(public.project_org_id(project_id)))
  with check (public.is_org_admin(public.project_org_id(project_id)));

-- ---------------------------------------------------------------------------
-- Generic project-scoped read/write macros via policies per table
-- ---------------------------------------------------------------------------

-- knowledge_records
create policy knowledge_records_select
  on public.knowledge_records for select
  to authenticated
  using (
    public.is_project_accessible(project_id)
    and deleted_at is null
    and (
      not confidential
      or public.can_read_confidential(project_id)
    )
  );

create policy knowledge_records_insert
  on public.knowledge_records for insert
  to authenticated
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy knowledge_records_update
  on public.knowledge_records for update
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy knowledge_records_delete
  on public.knowledge_records for delete
  to authenticated
  using (public.is_org_admin(public.project_org_id(project_id)));

-- knowledge_sources
create policy knowledge_sources_select
  on public.knowledge_sources for select
  to authenticated
  using (
    exists (
      select 1 from public.knowledge_records kr
      where kr.id = knowledge_record_id
        and public.is_project_accessible(kr.project_id)
        and kr.deleted_at is null
        and (not kr.confidential or public.can_read_confidential(kr.project_id))
    )
  );

create policy knowledge_sources_mutate
  on public.knowledge_sources for all
  to authenticated
  using (
    exists (
      select 1 from public.knowledge_records kr
      where kr.id = knowledge_record_id
        and public.can_write_project(kr.project_id)
        and not public.is_viewer_only(kr.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.knowledge_records kr
      where kr.id = knowledge_record_id
        and public.can_write_project(kr.project_id)
        and not public.is_viewer_only(kr.project_id)
    )
  );

-- documents
create policy documents_select
  on public.documents for select
  to authenticated
  using (
    public.is_project_accessible(project_id)
    and deleted_at is null
    and (not confidential or public.can_read_confidential(project_id))
  );

create policy documents_mutate
  on public.documents for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

-- document_chunks
create policy document_chunks_select
  on public.document_chunks for select
  to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id
        and public.is_project_accessible(d.project_id)
        and d.deleted_at is null
        and (not d.confidential or public.can_read_confidential(d.project_id))
    )
  );

create policy document_chunks_mutate
  on public.document_chunks for all
  to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id
        and public.can_write_project(d.project_id)
        and not public.is_viewer_only(d.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.documents d
      where d.id = document_id
        and public.can_write_project(d.project_id)
        and not public.is_viewer_only(d.project_id)
    )
  );

-- conversations (own + project access)
create policy conversations_select
  on public.conversations for select
  to authenticated
  using (
    user_id = auth.uid()
    and public.is_project_accessible(project_id)
    and deleted_at is null
  );

create policy conversations_mutate
  on public.conversations for all
  to authenticated
  using (user_id = auth.uid() and public.can_write_project(project_id))
  with check (user_id = auth.uid() and public.can_write_project(project_id));

-- messages
create policy messages_select
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.user_id = auth.uid()
        and public.is_project_accessible(c.project_id)
    )
  );

create policy messages_insert
  on public.messages for insert
  to authenticated
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.user_id = auth.uid()
        and public.can_write_project(c.project_id)
    )
  );

-- prompts & versions
create policy prompts_select
  on public.prompts for select
  to authenticated
  using (public.is_project_accessible(project_id) and deleted_at is null);

create policy prompts_mutate
  on public.prompts for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy prompt_versions_select
  on public.prompt_versions for select
  to authenticated
  using (
    exists (
      select 1 from public.prompts p
      where p.id = prompt_id
        and public.is_project_accessible(p.project_id)
        and p.deleted_at is null
    )
  );

create policy prompt_versions_mutate
  on public.prompt_versions for all
  to authenticated
  using (
    exists (
      select 1 from public.prompts p
      where p.id = prompt_id
        and public.can_write_project(p.project_id)
        and not public.is_viewer_only(p.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.prompts p
      where p.id = prompt_id
        and public.can_write_project(p.project_id)
        and not public.is_viewer_only(p.project_id)
    )
  );

-- research_topics
create policy research_topics_select
  on public.research_topics for select
  to authenticated
  using (
    public.is_project_accessible(project_id)
    and deleted_at is null
    and (not confidential or public.can_read_confidential(project_id))
  );

create policy research_topics_mutate
  on public.research_topics for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

-- architecture
create policy architecture_components_select
  on public.architecture_components for select
  to authenticated
  using (public.is_project_accessible(project_id) and deleted_at is null);

create policy architecture_components_mutate
  on public.architecture_components for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy architecture_decisions_select
  on public.architecture_decisions for select
  to authenticated
  using (public.is_project_accessible(project_id) and deleted_at is null);

create policy architecture_decisions_mutate
  on public.architecture_decisions for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

-- decisions
create policy decisions_select
  on public.decisions for select
  to authenticated
  using (
    public.is_project_accessible(project_id)
    and deleted_at is null
    and (not confidential or public.can_read_confidential(project_id))
  );

create policy decisions_insert
  on public.decisions for insert
  to authenticated
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy decisions_update
  on public.decisions for update
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy decisions_delete
  on public.decisions for delete
  to authenticated
  using (public.is_org_admin(public.project_org_id(project_id)));

-- experiments & results
create policy experiments_select
  on public.experiments for select
  to authenticated
  using (
    public.is_project_accessible(project_id)
    and deleted_at is null
    and (not confidential or public.can_read_confidential(project_id))
  );

create policy experiments_mutate
  on public.experiments for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy experiment_results_select
  on public.experiment_results for select
  to authenticated
  using (
    exists (
      select 1 from public.experiments e
      where e.id = experiment_id
        and public.is_project_accessible(e.project_id)
        and e.deleted_at is null
        and (not e.confidential or public.can_read_confidential(e.project_id))
    )
  );

create policy experiment_results_mutate
  on public.experiment_results for all
  to authenticated
  using (
    exists (
      select 1 from public.experiments e
      where e.id = experiment_id
        and public.can_write_project(e.project_id)
        and not public.is_viewer_only(e.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.experiments e
      where e.id = experiment_id
        and public.can_write_project(e.project_id)
        and not public.is_viewer_only(e.project_id)
    )
  );

-- milestones & tasks
create policy milestones_select
  on public.milestones for select
  to authenticated
  using (public.is_project_accessible(project_id) and deleted_at is null);

create policy milestones_mutate
  on public.milestones for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

create policy tasks_select
  on public.tasks for select
  to authenticated
  using (
    public.is_project_accessible(project_id)
    and deleted_at is null
    and (not confidential or public.can_read_confidential(project_id))
  );

create policy tasks_mutate
  on public.tasks for all
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));

-- comments
create policy comments_select
  on public.comments for select
  to authenticated
  using (public.is_project_accessible(project_id) and deleted_at is null);

create policy comments_insert
  on public.comments for insert
  to authenticated
  with check (
    public.can_write_project(project_id)
    and not public.is_viewer_only(project_id)
    and author_id = auth.uid()
  );

create policy comments_update
  on public.comments for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

-- notifications (own only)
create policy notifications_select
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy notifications_update
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy notifications_insert
  on public.notifications for insert
  to authenticated
  with check (true);

-- audit_logs: insert for writers; read for org admins
create policy audit_logs_select_admin
  on public.audit_logs for select
  to authenticated
  using (
  organisation_id is not null and public.is_org_admin(organisation_id)
  or (
    project_id is not null and public.is_org_admin(public.project_org_id(project_id))
  )
);

create policy audit_logs_insert
  on public.audit_logs for insert
  to authenticated
  with check (true);

-- No UPDATE/DELETE policies on audit_logs (append-only; triggers enforce)

-- ========== 20241207000004_storage.sql ==========

-- Vallinate | KitchenIQ Command Centre — storage buckets & RLS
-- Object path convention: {organisation_id}/{project_id}/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('documents', 'documents', false, 52428800, null),
  ('architecture-diagrams', 'architecture-diagrams', false, 20971520, array['image/png', 'image/jpeg', 'image/svg+xml', 'application/pdf']),
  ('exports', 'exports', false, 104857600, null)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Parse first path segment as organisation UUID
create or replace function public.storage_org_id(object_name text)
returns uuid
language sql
immutable
as $$
  select nullif(split_part(object_name, '/', 1), '')::uuid;
$$;

create or replace function public.storage_project_id(object_name text)
returns uuid
language sql
immutable
as $$
  select nullif(split_part(object_name, '/', 2), '')::uuid;
$$;

create or replace function public.storage_can_read(bucket text, object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    bucket in ('documents', 'architecture-diagrams', 'exports')
    and public.is_project_accessible(public.storage_project_id(object_name))
    and public.is_org_member(public.storage_org_id(object_name));
$$;

create or replace function public.storage_can_write(bucket text, object_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    bucket in ('documents', 'architecture-diagrams', 'exports')
    and public.can_write_project(public.storage_project_id(object_name))
    and not public.is_viewer_only(public.storage_project_id(object_name))
    and public.is_org_member(public.storage_org_id(object_name));
$$;

-- SELECT (download / list)
create policy storage_objects_select_kitcheniq
  on storage.objects for select
  to authenticated
  using (public.storage_can_read(bucket_id, name));

-- INSERT (upload)
create policy storage_objects_insert_kitcheniq
  on storage.objects for insert
  to authenticated
  with check (public.storage_can_write(bucket_id, name));

-- UPDATE (replace metadata / upsert)
create policy storage_objects_update_kitcheniq
  on storage.objects for update
  to authenticated
  using (public.storage_can_write(bucket_id, name))
  with check (public.storage_can_write(bucket_id, name));

-- DELETE
create policy storage_objects_delete_kitcheniq
  on storage.objects for delete
  to authenticated
  using (
    public.storage_can_write(bucket_id, name)
    and public.is_org_admin(public.storage_org_id(name))
  );

-- ========== 20241207000005_seed_kitcheniq.sql ==========

-- Vallinate | KitchenIQ Command Centre — seed data
-- Imported from product/research brief; NOT independently verified scientific findings.

-- Stable IDs for references from app fixtures
-- Organisation Vallinate
-- Project KitchenIQ

insert into public.organisations (id, name, slug, description)
values (
  'a0000000-0000-4000-8000-000000000001',
  'Vallinate',
  'vallinate',
  'Vallinate — smart kitchen sensing and KitchenIQ research programme.'
)
on conflict (id) do nothing;

insert into public.projects (id, organisation_id, name, slug, description)
values (
  'a0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000001',
  'KitchenIQ',
  'kitcheniq',
  'KitchenIQ Command Centre — multimodal food preparation intelligence and sensing architecture.'
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Knowledge records (brief import; each tagged via source metadata)
-- ---------------------------------------------------------------------------

insert into public.knowledge_records (id, project_id, title, summary, body, status, confidential, tags)
values
  (
    'b1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Smart cutting-board architecture',
    '[Imported context] Primary edge device: instrumented cutting board aggregating weigh, motion, and optional chemical/visual sensing.',
    'Imported from Vallinate/KitchenIQ brief. Not independently verified. The cutting board is the central kitchen surface for load, motion, and optional adjunct sensors.',
    'confirmed_direction',
    false,
    array['hardware', 'edge', 'cutting-board']
  ),
  (
    'b1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Single load cell (6–10 kg range)',
    '[Imported context] One primary load cell rated for 6–10 kg on the board; not distributed across cookware.',
    'Brief direction: single high-capacity load cell for board-level weighing during prep.',
    'confirmed_direction',
    false,
    array['load-cell', 'weighing']
  ),
  (
    'b1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'HX711 ADC for load cell',
    '[Imported context] HX711 amplifier/ADC pairing for the primary load cell.',
    'Imported hardware stack note from brief.',
    'confirmed_direction',
    false,
    array['hx711', 'adc']
  ),
  (
    'b1000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000002',
    'MEMS accelerometer on board',
    '[Imported context] MEMS accelerometer captures board motion, taps, and stability during cutting.',
    'Motion sensing supports activity classification and quality-of-prep heuristics.',
    'confirmed_direction',
    false,
    array['mems', 'motion']
  ),
  (
    'b1000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000002',
    'No load cells in pots or pans',
    '[Imported context] Explicit non-goal: avoid load cells embedded in pots/pans; board-centric weighing only.',
    'Historical product constraint from brief.',
    'historical_decision',
    false,
    array['weighing', 'scope']
  ),
  (
    'b1000000-0000-4000-8000-000000000006',
    'a0000000-0000-4000-8000-000000000002',
    'Electrochemical sensing pathway',
    '[Imported context] Electrochemical sensing explored for analyte cues (e.g. glucose, pH, sodium).',
    'Lab-scale direction; requires validation for kitchen environments.',
    'under_validation',
    false,
    array['electrochemistry', 'sensing']
  ),
  (
    'b1000000-0000-4000-8000-000000000007',
    'a0000000-0000-4000-8000-000000000002',
    'Potentiostat MVP',
    '[Imported context] Minimal potentiostat electronics MVP for electrochemical experiments.',
    'Engineering prototype stage per brief.',
    'under_validation',
    false,
    array['potentiostat', 'hardware']
  ),
  (
    'b1000000-0000-4000-8000-000000000008',
    'a0000000-0000-4000-8000-000000000002',
    'Glucose, pH, and sodium analyte candidates',
    '[Imported context] Candidate analytes for electrochemical channels: glucose, pH, sodium.',
    'Candidate list from brief — not validated for in-kitchen use.',
    'proposed',
    false,
    array['analytes', 'electrochemistry']
  ),
  (
    'b1000000-0000-4000-8000-000000000009',
    'a0000000-0000-4000-8000-000000000002',
    'Camera-based food recognition',
    '[Imported context] Overhead or bench camera for visual food and preparation recognition.',
    'Part of multimodal stack.',
    'confirmed_direction',
    false,
    array['vision', 'camera']
  ),
  (
    'b1000000-0000-4000-8000-000000000010',
    'a0000000-0000-4000-8000-000000000002',
    'Weight measurement on board',
    '[Imported context] Weight measurement as core modality tied to cutting-board load cell.',
    'Complements vision and optional chemical sensing.',
    'confirmed_direction',
    false,
    array['weighing']
  ),
  (
    'b1000000-0000-4000-8000-000000000011',
    'a0000000-0000-4000-8000-000000000002',
    'Electronic nose (e-nose)',
    '[Imported context] E-nose modality under consideration for aroma/volatile cues.',
    'Exploratory; kitchen interference TBD.',
    'proposed',
    false,
    array['e-nose', 'volatile']
  ),
  (
    'b1000000-0000-4000-8000-000000000012',
    'a0000000-0000-4000-8000-000000000002',
    'Near-infrared (NIR) sensing',
    '[Imported context] NIR sensing candidate for composition hints.',
    'Exploratory modality from brief.',
    'proposed',
    false,
    array['nir', 'spectroscopy']
  ),
  (
    'b1000000-0000-4000-8000-000000000013',
    'a0000000-0000-4000-8000-000000000002',
    'Uncertainty-triggered sensor selection',
    '[Imported context] When model uncertainty is high, selectively invoke additional sensors/modalities.',
    'Active inference style routing from brief.',
    'proposed',
    false,
    array['fusion', 'uncertainty']
  ),
  (
    'b1000000-0000-4000-8000-000000000014',
    'a0000000-0000-4000-8000-000000000002',
    'Multimodal fusion',
    '[Imported context] Fuse weight, motion, vision, and optional chemical/volatile/NIR evidence.',
    'Core KitchenIQ integration pattern.',
    'confirmed_direction',
    false,
    array['fusion', 'multimodal']
  ),
  (
    'b1000000-0000-4000-8000-000000000015',
    'a0000000-0000-4000-8000-000000000002',
    'DINOv2 visual backbone',
    '[Imported context] DINOv2 as candidate self-supervised visual foundation model.',
    'Model choice subject to kitchen-domain adaptation.',
    'proposed',
    false,
    array['dinov2', 'ml']
  ),
  (
    'b1000000-0000-4000-8000-000000000016',
    'a0000000-0000-4000-8000-000000000002',
    'KitchenIQ visual adapter',
    '[Imported context] Domain adapter / fine-tune head on top of visual foundation for kitchen scenes.',
    'Planned ML component.',
    'under_validation',
    false,
    array['adapter', 'vision']
  ),
  (
    'b1000000-0000-4000-8000-000000000017',
    'a0000000-0000-4000-8000-000000000002',
    'Identity, family, and state representations',
    '[Imported context] Represent ingredients and preparations with identity, family taxonomy, and state (raw, chopped, cooked, etc.).',
    'Ontology direction for retrieval and fusion.',
    'under_validation',
    false,
    array['ontology', 'representation']
  ),
  (
    'b1000000-0000-4000-8000-000000000018',
    'a0000000-0000-4000-8000-000000000002',
    'Positive pairs and hard negatives for training',
    '[Imported context] Contrastive training strategy using positive pairs and hard negatives across kitchen views.',
    'Training methodology note from brief.',
    'proposed',
    false,
    array['training', 'contrastive']
  ),
  (
    'b1000000-0000-4000-8000-000000000019',
    'a0000000-0000-4000-8000-000000000002',
    'Multimodal evidence objects',
    '[Imported context] Structured evidence units combining sensor streams for downstream reasoning.',
    'Supports fusion and auditability.',
    'confirmed_direction',
    false,
    array['evidence', 'fusion']
  ),
  (
    'b1000000-0000-4000-8000-000000000020',
    'a0000000-0000-4000-8000-000000000002',
    'Retrieval-based food identification',
    '[Imported context] Food ID via embedding retrieval over curated kitchen knowledge base.',
    'Alternative/complement to pure classification.',
    'proposed',
    false,
    array['retrieval', 'food-id']
  ),
  (
    'b1000000-0000-4000-8000-000000000021',
    'a0000000-0000-4000-8000-000000000002',
    'REC Chennai collaboration',
    '[Imported context] Academic collaboration context: Rajalakshmi Engineering College (REC), Chennai.',
    'Partnership note from brief — verify contacts separately.',
    'imported_context',
    false,
    array['collaboration', 'rec-chennai']
  ),
  (
    'b1000000-0000-4000-8000-000000000022',
    'a0000000-0000-4000-8000-000000000002',
    'IIT Madras research contact',
    '[Imported context] IIT Madras identified as research/university contact in brief.',
    'imported_context — confirm active engagement in Command Centre.',
    'imported_context',
    false,
    array['collaboration', 'iit-madras']
  ),
  (
    'b1000000-0000-4000-8000-000000000023',
    'a0000000-0000-4000-8000-000000000002',
    'Vallinate company association',
    '[Imported context] KitchenIQ programme operated under Vallinate corporate entity.',
    'Organisational context for IP and product direction.',
    'imported_context',
    false,
    array['vallinate', 'org']
  )
on conflict (id) do nothing;

insert into public.knowledge_sources (knowledge_record_id, label, source_type, citation, metadata)
select
  kr.id,
  'KitchenIQ programme brief (imported)',
  'imported_context',
  'Seeded migration 20241207000005 — not independently verified',
  jsonb_build_object(
    'verification', 'not_independently_verified',
    'imported_at', timezone('utc', now())
  )
from public.knowledge_records kr
where kr.project_id = 'a0000000-0000-4000-8000-000000000002'
  and kr.id between 'b1000000-0000-4000-8000-000000000001' and 'b1000000-0000-4000-8000-000000000023'
  and not exists (
    select 1 from public.knowledge_sources ks
    where ks.knowledge_record_id = kr.id
      and ks.source_type = 'imported_context'
  );

-- ---------------------------------------------------------------------------
-- Architecture components
-- ---------------------------------------------------------------------------

insert into public.architecture_components (id, project_id, parent_id, name, component_type, description)
values
  (
    'c1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    null,
    'Smart Cutting Board Edge Unit',
    'subsystem',
    'HX711 + load cell, MEMS accelerometer, local MCU, BLE/Wi-Fi uplink.'
  ),
  (
    'c1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'c1000000-0000-4000-8000-000000000001',
    'Weighing Channel',
    'module',
    'Single 6–10 kg load cell with HX711.'
  ),
  (
    'c1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    null,
    'KitchenIQ Fusion Service',
    'service',
    'Multimodal fusion, uncertainty routing, evidence store.'
  ),
  (
    'c1000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000002',
    'c1000000-0000-4000-8000-000000000003',
    'Visual Adapter (DINOv2)',
    'module',
    'Kitchen-domain visual encoder and retrieval index.'
  ),
  (
    'c1000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000002',
    null,
    'Electrochemical Lab Bench',
    'subsystem',
    'Potentiostat MVP and analyte experiment harness.'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Research topics
-- ---------------------------------------------------------------------------

insert into public.research_topics (id, project_id, title, description, status)
values
  (
    'd1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Kitchen-domain visual adaptation',
    'Fine-tune / adapt DINOv2 for Indian home-kitchen scenes and lighting.',
    'under_validation'
  ),
  (
    'd1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Electrochemical analyte feasibility',
    'Bench validation of glucose, pH, and sodium sensing pathways.',
    'under_validation'
  ),
  (
    'd1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'Uncertainty-gated multimodal fusion',
    'Trigger e-nose, NIR, or secondary vision when primary modality uncertainty exceeds threshold.',
    'proposed'
  ),
  (
    'd1000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000002',
    'Retrieval-based food identification',
    'Embedding index over ingredient identity/family/state representations.',
    'proposed'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Sample governance decisions (proposed)
-- ---------------------------------------------------------------------------

insert into public.decisions (id, project_id, title, description, rationale, status)
values
  (
    'e1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Adopt board-only weighing (no pot load cells)',
    'Confirm scope: all mass capture via cutting-board load cell only.',
    'Reduces cost and wash-cycle complexity; aligns with historical decision in brief.',
    'proposed'
  ),
  (
    'e1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Standardise on HX711 for weigh front-end',
    'Lock HX711 as default ADC for first production-intent board revision.',
    'Brief confirmed direction; pending EE sign-off.',
    'proposed'
  ),
  (
    'e1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'Pilot DINOv2 + KitchenIQ adapter for food ID',
    'Run pilot comparing pure classifier vs retrieval hybrid on internal dataset.',
    'De-risk model path before edge deployment.',
    'proposed'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Milestones
-- ---------------------------------------------------------------------------

insert into public.milestones (id, project_id, title, description, target_date)
values
  (
    'f1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Cutting board hardware Rev A',
    'Integrated load cell, HX711, MEMS, and data capture firmware.',
    (current_date + interval '90 days')::date
  ),
  (
    'f1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Potentiostat MVP characterisation',
    'Lab report on glucose/pH/sodium bench traces.',
    (current_date + interval '120 days')::date
  ),
  (
    'f1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'Multimodal fusion alpha',
    'End-to-end demo: weight + vision + uncertainty-triggered secondary sensor stub.',
    (current_date + interval '180 days')::date
  )
on conflict (id) do nothing;

-- ========== 20241207000006_schema_enhancements.sql ==========

-- Product-field enhancements for KitchenIQ Command Centre modules

alter table public.projects
  add column if not exists phase text,
  add column if not exists current_focus text;

alter table public.knowledge_records
  add column if not exists project_area text,
  add column if not exists author_name text,
  add column if not exists source_label text,
  add column if not exists recorded_on date default current_date,
  add column if not exists supersedes_id uuid references public.knowledge_records (id) on delete set null;

alter table public.documents
  add column if not exists category text,
  add column if not exists research_domain text,
  add column if not exists doi text,
  add column if not exists external_url text,
  add column if not exists publication_details text,
  add column if not exists summary text,
  add column if not exists notes text,
  add column if not exists tags text[] not null default '{}',
  add column if not exists provenance text;

alter table public.prompts
  add column if not exists tags text[] not null default '{}',
  add column if not exists research_area text,
  add column if not exists assignee_id uuid references public.profiles (id) on delete set null,
  add column if not exists approved boolean not null default false,
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by uuid references public.profiles (id) on delete set null,
  add column if not exists linked_document_ids uuid[] not null default '{}',
  add column if not exists linked_experiment_ids uuid[] not null default '{}';

alter table public.prompt_versions
  add column if not exists change_note text,
  add column if not exists metadata jsonb not null default '{}';

alter table public.decisions
  add column if not exists decision_code text,
  add column if not exists alternatives text,
  add column if not exists evidence text,
  add column if not exists owner_id uuid references public.profiles (id) on delete set null,
  add column if not exists decided_on date,
  add column if not exists related_document_ids uuid[] not null default '{}',
  add column if not exists related_component_ids uuid[] not null default '{}';

create unique index if not exists decisions_project_code_unique
  on public.decisions (project_id, decision_code)
  where decision_code is not null and deleted_at is null;

alter table public.experiments
  add column if not exists objective text,
  add column if not exists methodology text,
  add column if not exists independent_variables text,
  add column if not exists dependent_variables text,
  add column if not exists controls text,
  add column if not exists datasets text,
  add column if not exists equipment text,
  add column if not exists statistical_analysis text,
  add column if not exists limitations text,
  add column if not exists conclusions text,
  add column if not exists linked_decision_ids uuid[] not null default '{}',
  add column if not exists linked_document_ids uuid[] not null default '{}';

alter table public.architecture_components
  add column if not exists mermaid_source text,
  add column if not exists version_label text,
  add column if not exists dependencies text[] not null default '{}';

alter table public.tasks
  add column if not exists priority text not null default 'medium',
  add column if not exists workstream text,
  add column if not exists depends_on_task_ids uuid[] not null default '{}';

alter table public.conversations
  add column if not exists metadata jsonb not null default '{}';

-- Match RPC used by RAG semantic search (optional; safe if embeddings empty)
create or replace function public.match_document_chunks(
  p_project_id uuid,
  p_query_embedding extensions.vector(1536),
  p_match_count integer default 8
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
security invoker
as $$
  select
    dc.id,
    dc.document_id,
    dc.content,
    dc.metadata,
    (1 - (dc.embedding <=> p_query_embedding))::double precision as similarity
  from public.document_chunks dc
  join public.documents d on d.id = dc.document_id
  where d.project_id = p_project_id
    and d.deleted_at is null
    and dc.embedding is not null
  order by dc.embedding <=> p_query_embedding
  limit greatest(p_match_count, 1);
$$;

update public.projects
set phase = coalesce(phase, 'Research & architecture validation'),
    current_focus = coalesce(current_focus, 'Smart cutting-board sensing MVP')
where slug = 'kitcheniq';


-- ========== 20241207000007_bootstrap_owner.sql ==========

-- Invite acceptance only. No first-claimer owner takeover path is exposed.
-- Organisation owners create the (at most two) Auth users in the Supabase dashboard,
-- then issue invitations from Team. Members join via accept_invitation.

-- Accept invitation by email match
create or replace function public.accept_invitation(p_invitation_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_inv public.invitations%rowtype;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select email into v_email from public.profiles where id = v_uid;

  select * into v_inv
  from public.invitations
  where id = p_invitation_id
    and status = 'pending'
  for update;

  if not found then
    raise exception 'Invitation not found or not pending';
  end if;

  if lower(v_inv.email) <> lower(coalesce(v_email, '')) then
    raise exception 'Invitation email does not match signed-in user';
  end if;

  if v_inv.expires_at is not null and v_inv.expires_at < timezone('utc', now()) then
    update public.invitations set status = 'expired' where id = v_inv.id;
    raise exception 'Invitation expired';
  end if;

  insert into public.organisation_members (organisation_id, user_id, role, active)
  values (v_inv.organisation_id, v_uid, v_inv.role, true)
  on conflict (organisation_id, user_id) do update
    set role = excluded.role, active = true, deleted_at = null, updated_at = timezone('utc', now());

  update public.invitations
  set status = 'accepted', accepted_at = timezone('utc', now())
  where id = v_inv.id;

  return v_inv.organisation_id;
end;
$$;

revoke all on function public.accept_invitation(uuid) from public;
grant execute on function public.accept_invitation(uuid) to authenticated;

-- Explicitly ensure no claim_organisation_owner exists / is executable
drop function if exists public.claim_organisation_owner(text);


-- ========== 20241207000008_lock_down_bootstrap.sql ==========

-- Hard lock-down: never allow first-claimer owner takeover.
-- Required after / with 007. Do not skip this migration.

drop function if exists public.claim_organisation_owner(text);

-- Invited signed-in users can read their own pending invitations.
drop policy if exists invitations_select_invitee on public.invitations;
create policy invitations_select_invitee
  on public.invitations for select
  to authenticated
  using (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and status = 'pending'
  );

-- Optional helper for invitee lookup (authenticated only; signup is disabled).
create or replace function public.get_pending_invitation(p_invitation_id uuid, p_email text)
returns table (
  id uuid,
  email text,
  role public.organisation_role,
  expires_at timestamptz,
  status public.invitation_status
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  return query
  select i.id, i.email, i.role, i.expires_at, i.status
  from public.invitations i
  where i.id = p_invitation_id
    and lower(i.email) = lower(p_email)
    and i.status = 'pending'
  limit 1;
end;
$$;

revoke all on function public.get_pending_invitation(uuid, text) from public;
grant execute on function public.get_pending_invitation(uuid, text) to authenticated;


-- ========== 20241207000009_decision_approval_rls.sql ==========

-- Decision status changes that approve/reject/supersede require owner/admin/advisor.

create or replace function public.can_approve_project_decisions(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.org_role(public.project_org_id(p_project_id))
      in ('owner', 'administrator', 'academic_advisor'),
    false
  );
$$;

revoke all on function public.can_approve_project_decisions(uuid) from public;
grant execute on function public.can_approve_project_decisions(uuid) to authenticated;

create or replace function public.enforce_decision_status_authorization()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    if not public.can_approve_project_decisions(new.project_id) then
      raise exception 'Insufficient role to change decision status to %', new.status;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists decisions_enforce_status_authorization on public.decisions;
create trigger decisions_enforce_status_authorization
  before update of status on public.decisions
  for each row execute function public.enforce_decision_status_authorization();

-- Keep write access for contributors, but status transitions are gated by the trigger above.
drop policy if exists decisions_update on public.decisions;
create policy decisions_update
  on public.decisions for update
  to authenticated
  using (public.can_write_project(project_id) and not public.is_viewer_only(project_id))
  with check (public.can_write_project(project_id) and not public.is_viewer_only(project_id));


-- ===== Owner workspace bootstrap (idempotent) =====
-- Idempotent owner workspace bootstrap for authenticated users.
-- Safe for Vercel/private company use: if Vallinate org has zero members,
-- the first signed-in user becomes owner and KitchenIQ project is ensured.
-- If org already has members, non-members must use invitations.

create or replace function public.ensure_owner_workspace()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_org_id uuid;
  v_project_id uuid;
  v_member_count integer;
  v_role public.organisation_role;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select email into v_email from public.profiles where id = v_uid;

  -- Prefer existing membership
  select om.organisation_id, om.role
    into v_org_id, v_role
  from public.organisation_members om
  where om.user_id = v_uid
    and om.active
    and om.deleted_at is null
  order by om.created_at
  limit 1;

  if v_org_id is null then
    select id into v_org_id
    from public.organisations
    where slug = 'vallinate'
      and deleted_at is null
    limit 1;

    if v_org_id is null then
      insert into public.organisations (id, name, slug, description)
      values (
        'a0000000-0000-4000-8000-000000000001',
        'Vallinate',
        'vallinate',
        'Vallinate company workspace'
      )
      on conflict (id) do update
        set name = excluded.name,
            slug = excluded.slug,
            deleted_at = null
      returning id into v_org_id;

      if v_org_id is null then
        select id into v_org_id from public.organisations where slug = 'vallinate' limit 1;
      end if;
    end if;

    select count(*) into v_member_count
    from public.organisation_members
    where organisation_id = v_org_id
      and active
      and deleted_at is null;

    if v_member_count > 0 then
      raise exception 'Organisation already has members. Request an invitation.';
    end if;

    insert into public.organisation_members (organisation_id, user_id, role, active)
    values (v_org_id, v_uid, 'owner', true)
    on conflict (organisation_id, user_id) do update
      set role = 'owner', active = true, deleted_at = null, updated_at = timezone('utc', now());

    v_role := 'owner';
  end if;

  -- Ensure KitchenIQ project
  select id into v_project_id
  from public.projects
  where organisation_id = v_org_id
    and slug = 'kitcheniq'
    and deleted_at is null
  limit 1;

  if v_project_id is null then
    insert into public.projects (
      id, organisation_id, name, slug, description, phase, current_focus
    )
    values (
      'a0000000-0000-4000-8000-000000000002',
      v_org_id,
      'KitchenIQ',
      'kitcheniq',
      'KitchenIQ product development and research programme',
      'Research & architecture validation',
      'Smart cutting-board sensing MVP'
    )
    on conflict (id) do update
      set organisation_id = excluded.organisation_id,
          name = excluded.name,
          slug = excluded.slug,
          deleted_at = null
    returning id into v_project_id;

    if v_project_id is null then
      select id into v_project_id
      from public.projects
      where organisation_id = v_org_id and slug = 'kitcheniq'
      limit 1;
    end if;
  end if;

  insert into public.project_members (project_id, user_id, role)
  values (v_project_id, v_uid, coalesce(v_role, 'owner'))
  on conflict (project_id, user_id) do update
    set role = excluded.role, deleted_at = null, updated_at = timezone('utc', now());

  return jsonb_build_object(
    'organisation_id', v_org_id,
    'project_id', v_project_id,
    'role', v_role,
    'email', v_email
  );
end;
$$;

revoke all on function public.ensure_owner_workspace() from public;
grant execute on function public.ensure_owner_workspace() to authenticated;

-- Tighten: only allow org insert via security definer paths (drop open insert)
drop policy if exists organisations_insert_authenticated on public.organisations;
