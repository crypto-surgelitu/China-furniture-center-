-- Phase 3.1 audit remediation: fixes every CRITICAL/HIGH/MEDIUM finding from
-- the 2026-12-15 backend-auditor run on 002_phase3_schema_extensions
-- (renamed 20261215093128_phase3_schema_extensions.sql — CRITICAL C1: the
-- '002_' prefix sorted before the Phase-1 migrations and broke fresh-DB
-- provisioning). LOW findings are deferred to the Phase 3 final cleanup pass
-- (docs/TASKS.md §7).
--
-- Applies against PostgreSQL 17.12 (CREATE POLICY ... IF NOT EXISTS does not
-- exist before PG 18 → policies use guarded DO blocks; constraints use
-- pg_constraint guards). All statements are idempotent; NO DROP COLUMN and
-- NO ALTER TYPE anywhere.
--
-- Fixes: status vocabulary + NOT NULL (H2), availability check (H3),
-- nav-slug alignment (H4), audit_log + write-audit backstop (H5),
-- site_settings policy TO/USING/WITH CHECK + delete-grant revoke (M6/M7),
-- rate-limit normalisation + advisory lock (M8/M9), sub-category hierarchy
-- guards (M10), partial public indexes (M11), site_settings created_at (M12),
-- specification JSON object check (M13), soft-delete/publish consistency
-- (M14), boundary length checks (M15).

-- ---------------------------------------------------------------------------
-- 1. categories: parent_id (two levels max) + cycle guard
-- ---------------------------------------------------------------------------

alter table public.categories
  add column if not exists parent_id uuid
    references public.categories(id) on delete restrict;

create index if not exists categories_parent_id_idx
  on public.categories (parent_id);

create or replace function public.prevent_category_cycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.parent_id is not null then
    if new.parent_id = new.id then
      raise exception 'A category cannot be its own parent' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from public.categories c
      where c.id = new.parent_id
        and c.parent_id is not null
    ) then
      raise exception 'Only two category levels are supported' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.prevent_category_cycle()
  from public, anon, authenticated;

drop trigger if exists categories_parent_guard on public.categories;
create trigger categories_parent_guard
  before insert or update of parent_id on public.categories
  for each row execute function public.prevent_category_cycle();

-- ---------------------------------------------------------------------------
-- 2. products: status/availability/specification/deleted checks + lengths
-- ---------------------------------------------------------------------------

-- Backfill status from the actual visibility flag, then constrain it to the
-- DESIGN.md §9 vocabulary (draft/published) — supersedes the interim
-- 'active' default (docs/TASKS.md §7).
update public.products
set status = case when is_published then 'published' else 'draft' end
where status is null or status = 'active' or status not in ('draft', 'published');

alter table public.products alter column status set default 'draft';
alter table public.products alter column status set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_status_check'
                 and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_status_check
      check (status in ('draft', 'published'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_availability_check'
                 and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_availability_check
      check (availability is null or availability in ('in_stock', 'made_to_order', 'out_of_stock'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_deleted_unpublished_check'
                 and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_deleted_unpublished_check
      check (deleted_at is null or is_published = false);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_specification_object_check'
                 and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_specification_object_check
      check (specification is null or jsonb_typeof(specification) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_name_length_check'
                 and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_name_length_check
      check (length(btrim(name)) between 1 and 200);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_description_length_check'
                 and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_description_length_check
      check (description is null or length(description) <= 10000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_availability_length_check'
                 and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_availability_length_check
      check (availability is null or length(btrim(availability)) <= 60);
  end if;
end;
$$;

-- The sub-category must belong to the product's category (parent link).
create or replace function public.validate_product_subcategory()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.sub_category_id is not null then
    if not exists (
      select 1 from public.categories c
      where c.id = new.sub_category_id
        and c.parent_id = new.category_id
    ) then
      raise exception 'The sub-category must belong to the product category'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.validate_product_subcategory()
  from public, anon, authenticated;

drop trigger if exists products_subcategory_guard on public.products;
create trigger products_subcategory_guard
  before insert or update of sub_category_id, category_id on public.products
  for each row execute function public.validate_product_subcategory();

-- ---------------------------------------------------------------------------
-- 3. product_images: URL emptiness/length bound
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'product_images_url_check'
                 and conrelid = 'public.product_images'::regclass) then
    alter table public.product_images
      add constraint product_images_url_check
      check (length(btrim(url)) between 1 and 500);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. enquiries: boundary lengths for the anonymous Data API surface
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'enquiries_name_length_check'
                 and conrelid = 'public.enquiries'::regclass) then
    alter table public.enquiries
      add constraint enquiries_name_length_check
      check (length(btrim(name)) between 1 and 120);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'enquiries_message_length_check'
                 and conrelid = 'public.enquiries'::regclass) then
    alter table public.enquiries
      add constraint enquiries_message_length_check
      check (length(btrim(message)) between 1 and 3000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'enquiries_interest_length_check'
                 and conrelid = 'public.enquiries'::regclass) then
    alter table public.enquiries
      add constraint enquiries_interest_length_check
      check (interest is null or length(btrim(interest)) <= 200);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. site_settings: created_at + length bounds + policy fix + no staff delete
-- ---------------------------------------------------------------------------

alter table public.site_settings
  add column if not exists created_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'site_settings_email_length_check'
                 and conrelid = 'public.site_settings'::regclass) then
    alter table public.site_settings
      add constraint site_settings_email_length_check
      check (email is null or length(btrim(email)) <= 254);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'site_settings_phone_length_check'
                 and conrelid = 'public.site_settings'::regclass) then
    alter table public.site_settings
      add constraint site_settings_phone_length_check
      check (phone is null or length(btrim(phone)) <= 30);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'site_settings_whatsapp_length_check'
                 and conrelid = 'public.site_settings'::regclass) then
    alter table public.site_settings
      add constraint site_settings_whatsapp_length_check
      check (whatsapp is null or length(btrim(whatsapp)) <= 30);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'site_settings_hours_length_check'
                 and conrelid = 'public.site_settings'::regclass) then
    alter table public.site_settings
      add constraint site_settings_hours_length_check
      check (hours is null or length(btrim(hours)) <= 500);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'site_settings_address_length_check'
                 and conrelid = 'public.site_settings'::regclass) then
    alter table public.site_settings
      add constraint site_settings_address_length_check
      check (address is null or length(btrim(address)) <= 300);
  end if;
end;
$$;

-- Policy fix (M6/M7): scope the modify policy to authenticated with an
-- explicit WITH CHECK, and remove the staff DELETE surface — the single
-- settings row must never be deletable.
drop policy if exists "Staff can modify site settings" on public.site_settings;
create policy "Staff can modify site settings"
  on public.site_settings for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

revoke delete on public.site_settings from authenticated;

-- ---------------------------------------------------------------------------
-- 6. audit_log: schema + write-audit backstop for sensitive tables (H5)
-- ---------------------------------------------------------------------------

create table if not exists public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.admin_users(id) on delete set null,
  action      text not null,
  entity_type text not null,
  entity_id   text,
  before_data jsonb,
  after_data  jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists audit_log_created_at_idx
  on public.audit_log (created_at desc);
create index if not exists audit_log_entity_idx
  on public.audit_log (entity_type, entity_id);
create index if not exists audit_log_actor_idx
  on public.audit_log (actor_id);

alter table public.audit_log enable row level security;

revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

drop trigger if exists set_updated_at_audit_log on public.audit_log;
create trigger set_updated_at_audit_log
  before update on public.audit_log
  for each row execute function public.set_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'audit_log' and policyname = 'audit_log_staff_select') then
    create policy "audit_log_staff_select"
      on public.audit_log for select to authenticated
      using (public.is_staff());
  end if;
end;
$$;

-- Generic change logger: staff writes to categories, products and
-- site_settings are attributed in the same transaction. Enquiries are
-- deliberately NOT audited with full bodies (PII minimisation,
-- docs/DATABASE.md §3.7).
create or replace function public.audit_table_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entity_id text;
  v_action    text;
begin
  if tg_op = 'DELETE' then
    v_entity_id := old.id::text;
    v_action    := tg_table_name || '.delete';
    insert into public.audit_log (actor_id, action, entity_type, entity_id, before_data)
    values (auth.uid(), v_action, tg_table_name, v_entity_id, to_jsonb(old));
    return old;
  elsif tg_op = 'UPDATE' then
    v_entity_id := new.id::text;
    v_action    := tg_table_name || '.update';
    insert into public.audit_log (actor_id, action, entity_type, entity_id, before_data, after_data)
    values (auth.uid(), v_action, tg_table_name, v_entity_id, to_jsonb(old), to_jsonb(new));
    return new;
  else
    v_entity_id := new.id::text;
    v_action    := tg_table_name || '.insert';
    insert into public.audit_log (actor_id, action, entity_type, entity_id, after_data)
    values (auth.uid(), v_action, tg_table_name, v_entity_id, to_jsonb(new));
    return new;
  end if;
end;
$$;

revoke execute on function public.audit_table_change()
  from public, anon, authenticated;

drop trigger if exists audit_categories_changes on public.categories;
create trigger audit_categories_changes
  after insert or update or delete on public.categories
  for each row execute function public.audit_table_change();

drop trigger if exists audit_products_changes on public.products;
create trigger audit_products_changes
  after insert or update or delete on public.products
  for each row execute function public.audit_table_change();

drop trigger if exists audit_site_settings_changes on public.site_settings;
create trigger audit_site_settings_changes
  after insert or update or delete on public.site_settings
  for each row execute function public.audit_table_change();

-- ---------------------------------------------------------------------------
-- 7. Rate limit v2: normalised contact matching + advisory lock (M8/M9)
-- ---------------------------------------------------------------------------

create or replace function public.check_enquiry_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email_norm text := null;
  v_phone_norm text;
begin
  -- The database owns the timestamp (docs/TASKS.md §7 M1).
  new.created_at := now();

  -- Serialise concurrent inserts sharing a contact so the count cannot race.
  if new.email is not null then
    v_email_norm := lower(btrim(new.email));
    perform pg_advisory_xact_lock(hashtextextended(v_email_norm, 0));
  end if;
  v_phone_norm := regexp_replace(new.phone, '\D', '', 'g');
  perform pg_advisory_xact_lock(hashtextextended(v_phone_norm, 1));

  if (
    select count(*)
    from public.enquiries e
    where e.created_at > now() - interval '10 minutes'
      and (
        (v_email_norm is not null and lower(btrim(e.email)) = v_email_norm)
        or regexp_replace(e.phone, '\D', '', 'g') = v_phone_norm
      )
  ) >= 5 then
    raise exception 'Too many enquiries. Please wait 10 minutes or contact us directly.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke execute on function public.check_enquiry_rate_limit()
  from public, anon, authenticated;

drop trigger if exists enquiries_rate_limit on public.enquiries;
create trigger enquiries_rate_limit
  before insert on public.enquiries
  for each row execute function public.check_enquiry_rate_limit();

-- Normalised-contact expression indexes keep the window count index-served.
create index if not exists enquiries_email_norm_created_idx
  on public.enquiries (lower(btrim(email)), created_at desc);
create index if not exists enquiries_phone_digits_created_idx
  on public.enquiries (regexp_replace(phone, '\D', '', 'g'), created_at desc);

-- ---------------------------------------------------------------------------
-- 8. Public-query indexes: drop the two low-cardinality single-column
--    indexes, add partial indexes for the real public predicates (M11)
-- ---------------------------------------------------------------------------

drop index if exists public.products_status_idx;
drop index if exists public.products_availability_idx;

create index if not exists products_public_created_idx
  on public.products (created_at desc)
  where is_published and deleted_at is null;

create index if not exists products_public_category_created_idx
  on public.products (category_id, created_at desc)
  where is_published and deleted_at is null;

-- ---------------------------------------------------------------------------
-- 9. Nav-slug alignment (H4): the frontend nav href is /collections/home
--    (src/config/site.ts, frontend-owned and untouchable in this phase), so
--    the dev-data category slug moves from 'home-furniture' to 'home'.
--    The seed file is updated to match in the same change.
-- ---------------------------------------------------------------------------

update public.categories
set slug = 'home'
where slug = 'home-furniture';
