-- Run AFTER you create the two Auth users in Supabase → Authentication → Users.
-- Replace the emails if different, then Run.

-- Kathiresan = owner
insert into public.organisation_members (organisation_id, user_id, role, active)
select
  'a0000000-0000-4000-8000-000000000001'::uuid,
  p.id,
  'owner'::public.organisation_role,
  true
from public.profiles p
where lower(p.email) = lower('kathirkathir2006@gmail.com')
on conflict (organisation_id, user_id) do update
  set role = 'owner', active = true, deleted_at = null;

insert into public.project_members (project_id, user_id, role)
select
  'a0000000-0000-4000-8000-000000000002'::uuid,
  p.id,
  'owner'::public.organisation_role
from public.profiles p
where lower(p.email) = lower('kathirkathir2006@gmail.com')
on conflict (project_id, user_id) do update
  set role = 'owner', deleted_at = null;

-- Karthikeyan = research_contributor (CHANGE EMAIL BELOW)
insert into public.organisation_members (organisation_id, user_id, role, active)
select
  'a0000000-0000-4000-8000-000000000001'::uuid,
  p.id,
  'research_contributor'::public.organisation_role,
  true
from public.profiles p
where lower(p.email) = lower('REPLACE_KARTHIKEYAN_EMAIL@example.com')
on conflict (organisation_id, user_id) do update
  set role = 'research_contributor', active = true, deleted_at = null;

insert into public.project_members (project_id, user_id, role)
select
  'a0000000-0000-4000-8000-000000000002'::uuid,
  p.id,
  'research_contributor'::public.organisation_role
from public.profiles p
where lower(p.email) = lower('REPLACE_KARTHIKEYAN_EMAIL@example.com')
on conflict (project_id, user_id) do update
  set role = 'research_contributor', deleted_at = null;
