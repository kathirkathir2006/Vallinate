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
