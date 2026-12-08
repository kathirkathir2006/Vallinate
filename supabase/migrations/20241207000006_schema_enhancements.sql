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
