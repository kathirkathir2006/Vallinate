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