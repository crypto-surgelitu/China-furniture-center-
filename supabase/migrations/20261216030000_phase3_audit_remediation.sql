-- Phase 3.2 audit remediation (backend-auditor, one run): schema-level fixes.
--
-- 1. The Phase-3.1 public insert policy + grant on enquiries are superseded
--    by the insert_enquiry() RPC (which validates the product reference and
--    writes the audit row). Direct anonymous inserts must now fail.
-- 2. Staff enquiry-status changes are audited transactionally with actor
--    attribution and before/after status values only (no contact data).
-- 3. Category boundary checks at the DB layer (the Zod schemas were the only
--    enforcement — AGENTS.md §8: constrain data in the database too).
--
-- Idempotent; no DROP COLUMN / no ALTER TYPE.

-- ---------------------------------------------------------------------------
-- 1. Close the direct anonymous insert surface
-- ---------------------------------------------------------------------------

drop policy if exists "enquiries_public_insert" on public.enquiries;
revoke insert on public.enquiries from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Transactional, attributed, redacted status audit
-- ---------------------------------------------------------------------------

create or replace function public.audit_enquiry_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_log (actor_id, action, entity_type, entity_id, before_data, after_data)
  values (
    auth.uid(),
    'enquiry.status',
    'enquiries',
    new.id::text,
    jsonb_build_object('status', old.status),
    jsonb_build_object('status', new.status)
  );
  return new;
end;
$$;

revoke execute on function public.audit_enquiry_status_change()
  from public, anon, authenticated;

drop trigger if exists audit_enquiry_status_changes on public.enquiries;
create trigger audit_enquiry_status_changes
  after update of status on public.enquiries
  for each row execute function public.audit_enquiry_status_change();

-- ---------------------------------------------------------------------------
-- 3. Category boundary checks (DB backstop for the Zod schemas)
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'categories_name_length_check'
                 and conrelid = 'public.categories'::regclass) then
    alter table public.categories
      add constraint categories_name_length_check
      check (length(btrim(name)) between 1 and 80);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'categories_slug_format_check'
                 and conrelid = 'public.categories'::regclass) then
    alter table public.categories
      add constraint categories_slug_format_check
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and length(slug) <= 100);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'categories_description_length_check'
                 and conrelid = 'public.categories'::regclass) then
    alter table public.categories
      add constraint categories_description_length_check
      check (description is null or length(description) <= 500);
  end if;
end;
$$;
