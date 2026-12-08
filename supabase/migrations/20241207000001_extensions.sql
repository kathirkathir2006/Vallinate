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