-- Phase 3.1 schema extensions: extend the applied Phase-1 tables, add
-- product_images and site_settings, staff write policies and the enquiry
-- rate-limit trigger.
--
-- Owner directives 2026-12-15 (docs/DECISIONS.md, docs/TASKS.md §7):
--   * Extends the applied Phase-1 schema (1796996240_phase1_core_schema,
--     1796997070_phase1_security_revoke_default_grants). Never recreates or
--     drops existing tables.
--   * Idempotent where possible: ADD COLUMN IF NOT EXISTS, CREATE TABLE IF
--     NOT EXISTS, guarded policies. NO DROP COLUMN and NO ALTER TYPE on
--     existing columns (risk of data loss).
--   * Repo-approved model: old_price numeric(14,2) NULL for strikethrough
--     pricing; a product_images table instead of a text[] array (per
--     docs/DECISIONS.md 2026-12-11); a single-row site_settings table (id = 1)
--     with typed columns instead of key/value pairs; enquiries keep
--     phone NOT NULL + email NULL; is_staff() in all staff policies.
--   * Public read on site_settings is intentional for this table only
--     (supersedes AGENTS.md §8; recorded in docs/TASKS.md §7).
--
-- Server note: PostgreSQL 17.12. CREATE POLICY ... IF NOT EXISTS does not
-- exist before PostgreSQL 18, so policies are created inside DO blocks that
-- check pg_policies first — the same idempotent intent ("no duplicate policy
-- errors") with the same effect.
--
-- Post-apply verification and the RLS test queries are recorded in
-- docs/TASKS.md §7 (MCP execution log).

-- ---------------------------------------------------------------------------
-- 1. categories: sort_order + staff write policies
-- ---------------------------------------------------------------------------

alter table public.categories
  add column if not exists sort_order integer not null default 0
  check (sort_order >= 0);

create index if not exists categories_sort_order_idx
  on public.categories (sort_order);

-- ---------------------------------------------------------------------------
-- 2. products: owner-approved Phase 3.1 columns
--    (deleted_at already exists from Phase 1; the guarded add is a no-op)
-- ---------------------------------------------------------------------------

alter table public.products
  add column if not exists old_price numeric(14,2),
  add column if not exists status text default 'active',
  add column if not exists availability text,
  add column if not exists specification jsonb,
  add column if not exists sub_category_id uuid
    references public.categories(id) on delete restrict,
  add column if not exists deleted_at timestamptz;

-- old_price is the former (struck-through) price: higher than the current
-- price when both are present (AGENTS.md §8 offer-price rule, owner-named
-- column old_price).
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_old_price_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_old_price_check
      check (old_price is null or (price is not null and old_price > price));
  end if;
end;
$$;

-- Indexes for the filters/sorts the UI uses (AGENTS.md §8).
create index if not exists products_sub_category_id_idx
  on public.products (sub_category_id);
create index if not exists products_status_idx
  on public.products (status);
create index if not exists products_availability_idx
  on public.products (availability);
create index if not exists products_price_idx
  on public.products (price);
create index if not exists products_created_at_idx
  on public.products (created_at desc);

-- ---------------------------------------------------------------------------
-- 3. product_images (owner columns: id, product_id, url, sort_order)
-- ---------------------------------------------------------------------------

create table if not exists public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url        text not null,
  sort_order integer not null default 0
);

create index if not exists product_images_product_id_idx
  on public.product_images (product_id, sort_order);

-- One row per image URL per product keeps the seed idempotent.
create unique index if not exists product_images_product_url_key
  on public.product_images (product_id, url);

alter table public.product_images enable row level security;

-- Platform default-grant caveat (docs/DATABASE.md §1a): every new table must
-- revoke the defaults and re-grant the minimal surface explicitly.
revoke all on public.product_images from anon, authenticated;
grant select on public.product_images to anon, authenticated;
grant select, insert, update, delete on public.product_images to authenticated;

-- ---------------------------------------------------------------------------
-- 4. enquiries: interest column + rate-limit support indexes
-- ---------------------------------------------------------------------------

alter table public.enquiries
  add column if not exists interest text;

-- Composite indexes for the rate-limit window check (owner directive).
create index if not exists enquiries_email_created_idx
  on public.enquiries (email, created_at desc);
create index if not exists enquiries_phone_created_idx
  on public.enquiries (phone, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. site_settings: single row (id = 1) with typed public columns
-- ---------------------------------------------------------------------------

create table if not exists public.site_settings (
  id         integer primary key default 1 check (id = 1),
  address    text,
  phone      text,
  email      text,
  hours      text,
  whatsapp   text,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_updated_at_site_settings on public.site_settings;
create trigger set_updated_at_site_settings
  before update on public.site_settings
  for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Enquiry rate limit: 5 inserts per 10 minutes sharing an email or phone
--    (owner directive). IP-based limiting stays in the server action
--    (docs/API.md §12).
-- ---------------------------------------------------------------------------

create or replace function public.check_enquiry_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The database owns the timestamp; a spoofed created_at would otherwise
  -- step outside the window (fixes docs/TASKS.md §7 M1).
  new.created_at := now();

  if (
    select count(*)
    from public.enquiries e
    where e.created_at > now() - interval '10 minutes'
      and (
        (new.email is not null and e.email = new.email)
        or e.phone = new.phone
      )
  ) >= 5 then
    raise exception 'Too many enquiries. Please wait 10 minutes or contact us directly.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists enquiries_rate_limit on public.enquiries;
create trigger enquiries_rate_limit
  before insert on public.enquiries
  for each row execute function public.check_enquiry_rate_limit();

-- Trigger function is not callable directly through the Data API.
revoke execute on function public.check_enquiry_rate_limit()
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. is_staff(): remove the public Data API surface (docs/TASKS.md §7 H1).
--    Policy expressions run with the privileges of the user running the query
--    (PostgreSQL docs, CREATE POLICY), so EXECUTE is re-granted to
--    authenticated — a literal revoke from authenticated would break every
--    staff policy.
-- ---------------------------------------------------------------------------

revoke execute on function public.is_staff() from public, anon, authenticated;
grant execute on function public.is_staff() to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Staff write policies (guarded, idempotent)
-- ---------------------------------------------------------------------------

-- categories: staff manage the catalogue.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'categories' and policyname = 'categories_staff_insert') then
    create policy "categories_staff_insert"
      on public.categories for insert to authenticated
      with check (public.is_staff());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'categories' and policyname = 'categories_staff_update') then
    create policy "categories_staff_update"
      on public.categories for update to authenticated
      using (public.is_staff())
      with check (public.is_staff());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'categories' and policyname = 'categories_staff_delete') then
    create policy "categories_staff_delete"
      on public.categories for delete to authenticated
      using (public.is_staff());
  end if;
end;
$$;

-- products: staff select all rows (incl. drafts), insert and update.
-- No DELETE policy: products are soft-deleted via update (docs/DATABASE.md §3.2).
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'products' and policyname = 'products_staff_select') then
    create policy "products_staff_select"
      on public.products for select to authenticated
      using (public.is_staff());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'products' and policyname = 'products_staff_insert') then
    create policy "products_staff_insert"
      on public.products for insert to authenticated
      with check (public.is_staff());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'products' and policyname = 'products_staff_update') then
    create policy "products_staff_update"
      on public.products for update to authenticated
      using (public.is_staff())
      with check (public.is_staff());
  end if;
end;
$$;

-- product_images: public read of images for published, non-deleted products;
-- staff manage rows.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'product_images' and policyname = 'product_images_public_read') then
    create policy "product_images_public_read"
      on public.product_images for select to anon, authenticated
      using (
        exists (
          select 1 from public.products p
          where p.id = product_id
            and p.is_published
            and p.deleted_at is null
        )
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'product_images' and policyname = 'product_images_staff_select') then
    create policy "product_images_staff_select"
      on public.product_images for select to authenticated
      using (public.is_staff());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'product_images' and policyname = 'product_images_staff_insert') then
    create policy "product_images_staff_insert"
      on public.product_images for insert to authenticated
      with check (public.is_staff());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'product_images' and policyname = 'product_images_staff_update') then
    create policy "product_images_staff_update"
      on public.product_images for update to authenticated
      using (public.is_staff())
      with check (public.is_staff());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'product_images' and policyname = 'product_images_staff_delete') then
    create policy "product_images_staff_delete"
      on public.product_images for delete to authenticated
      using (public.is_staff());
  end if;
end;
$$;

-- site_settings: public read, staff modify (owner-specified policy texts).
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'site_settings' and policyname = 'Public can read site settings') then
    create policy "Public can read site settings"
      on public.site_settings for select
      using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'site_settings' and policyname = 'Staff can modify site settings') then
    create policy "Staff can modify site settings"
      on public.site_settings for all
      using (public.is_staff());
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Minimal grants for the new staff write surface
--    (RLS remains the row gate; anon keeps read-only where granted)
-- ---------------------------------------------------------------------------

grant insert, update, delete on public.categories to authenticated;
grant insert, update on public.products to authenticated;
