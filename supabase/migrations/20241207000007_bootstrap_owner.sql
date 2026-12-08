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
