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
