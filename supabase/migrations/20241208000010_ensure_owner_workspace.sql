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
