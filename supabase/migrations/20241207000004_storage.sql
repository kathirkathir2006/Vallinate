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