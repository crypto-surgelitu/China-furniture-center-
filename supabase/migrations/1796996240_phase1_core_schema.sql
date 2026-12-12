-- Phase 1 core schema: categories, products, enquiries, admin_users
--
-- Applied 2026-12-11 to Supabase project ziobssulmugrallddltdb via the Supabase MCP.
-- Owner decisions recorded in docs/DECISIONS.md (2026-12-11, Phase 1 scope):
--   1. Categories are fully public-readable (no is_published column in Phase 1).
--   2. updated_at + set_updated_at() trigger on every table; products use
--      soft delete (deleted_at) from the start.
--   3. admin_users.id references auth.users(id); role check (owner, admin);
--      is_active flag; is_staff() RLS helper.
--   4. Phase 1 implements the 4-table subset of docs/DATABASE.md. The
--      remaining baseline tables/columns (product_images, site_settings,
--      audit_log, sub-categories, offer_price, availability, status enum,
--      specifications) are Phase 2 proposals in docs/DATABASE.md.
--
-- Timestamps: created_at and updated_at are timestamptz (UTC), updated_at is
-- maintained by the shared trigger below.
-- Money: price is numeric(14,2) (never float), null = price-on-request.
-- RLS: enabled on every table, default deny, explicit policies below.

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

-- Maintains updated_at on every table that has the column.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- categories: fully public read (owner decision 2026-12-11).
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  image_url   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- products: published + non-deleted rows are the only public surface.
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.categories(id) on delete restrict,
  name         text not null,
  slug         text not null,
  description  text,
  price        numeric(14,2) check (price is null or price >= 0),
  image_url    text,
  is_featured  boolean not null default false,
  is_published boolean not null default false,
  deleted_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Slug is unique among live (non-deleted) products; a soft-deleted product
-- releases its slug for reuse (docs/DATABASE.md baseline).
create unique index products_slug_key
  on public.products (slug)
  where deleted_at is null;

create index products_category_id_idx on public.products (category_id);
create index products_published_featured_idx
  on public.products (is_published, is_featured)
  where deleted_at is null;
create index products_deleted_at_idx on public.products (deleted_at);

-- enquiries: anonymous visitors insert; staff read and update; never deleted.
create table public.enquiries (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  name       text not null,
  email      text,
  phone      text not null,
  message    text not null,
  status     text not null default 'new'
             check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index enquiries_status_created_idx
  on public.enquiries (status, created_at desc);
create index enquiries_product_id_idx on public.enquiries (product_id);
create index enquiries_created_at_idx on public.enquiries (created_at desc);

-- admin_users: maps Supabase Auth users to staff records. Credentials and
-- sessions live in auth.users; this table holds role and active state only.
create table public.admin_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null unique,
  role       text not null default 'admin'
             check (role in ('owner', 'admin')),
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index admin_users_role_idx on public.admin_users (role);

-- ---------------------------------------------------------------------------
-- RLS helper
-- ---------------------------------------------------------------------------

-- Staff check used by RLS policies. Defined after admin_users because
-- SQL-language function bodies are validated at creation time.
-- security definer with a pinned search_path so policies do not recurse into
-- admin_users RLS and the search path cannot be hijacked.
create function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where id = auth.uid()
      and is_active
  );
$$;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create trigger set_updated_at_categories
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger set_updated_at_products
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger set_updated_at_enquiries
  before update on public.enquiries
  for each row execute function public.set_updated_at();

create trigger set_updated_at_admin_users
  before update on public.admin_users
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: enabled on every table, default deny
-- ---------------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.enquiries enable row level security;
alter table public.admin_users enable row level security;

-- categories: public read only, no anonymous writes.
create policy "categories_public_read"
  on public.categories
  for select
  to anon, authenticated
  using (true);

-- products: public reads published, non-deleted rows only. No public writes.
create policy "products_public_read"
  on public.products
  for select
  to anon, authenticated
  using (is_published and deleted_at is null);

-- enquiries: public insert with status forced to 'new'. No anonymous select.
create policy "enquiries_public_insert"
  on public.enquiries
  for insert
  to anon, authenticated
  with check (status = 'new');

-- enquiries: staff read and update only.
create policy "enquiries_staff_select"
  on public.enquiries
  for select
  to authenticated
  using (public.is_staff());

create policy "enquiries_staff_update"
  on public.enquiries
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- admin_users: staff read; ownership/management flows come in a later phase.
create policy "admin_users_staff_select"
  on public.admin_users
  for select
  to authenticated
  using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Data API exposure (least privilege; RLS still governs rows)
-- ---------------------------------------------------------------------------

grant select on public.categories, public.products to anon, authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, update on public.enquiries to authenticated;
grant select on public.admin_users to authenticated;
