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