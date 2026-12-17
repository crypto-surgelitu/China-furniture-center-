-- Phase 9.1: product-images storage bucket + RLS policies.
--
-- Owner-approved visibility decision (2026-12-18, confirmed before writing):
-- PUBLIC bucket, because anonymous <img> reads on the public catalogue need
-- the /storage/v1/object/public endpoint — Supabase never serves private
-- bucket objects through a public URL, so a private bucket would 404 every
-- product card/gallery image. Writes stay locked down by the RLS policies
-- below (staff only); reads are public by design (AGENTS.md §8,
-- docs/DATABASE.md §4).
--
-- Owner-approved limits (Phase 9.1 brief): 5 MB per object, MIME types
-- jpeg/jpg/png/webp/gif. Object path shape: <product_id>/<timestamp>-<name>.
--
-- Applied to the live project via the Supabase MCP on 2026-12-18 (the
-- Supabase CLI is not installed in this repo). The bucket insert and the
-- four policies were executed through the MCP SQL tool; the platform's
-- storage.objects owner rejected the whole-file apply_migration because of
-- the (unnecessary) ALTER statement, which this file therefore omits.

-- ---------------------------------------------------------------------------
-- 1. Bucket (idempotent: inserts, or re-asserts the approved config)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 2. RLS (default deny)
-- ---------------------------------------------------------------------------
--
-- storage.objects ships with RLS enabled on the Supabase platform (verified
-- live 2026-12-18: relrowsecurity = true), so no `alter table ... enable
-- row level security` is needed — and the migration-apply role is not the
-- owner of storage.objects, so that statement would fail with 42501 anyway.

-- ---------------------------------------------------------------------------
-- 3. Policies
-- ---------------------------------------------------------------------------

-- Public read: catalogue images render anonymously.
drop policy if exists "product_images_select_public" on storage.objects;
create policy "product_images_select_public"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-images');

-- Staff-only writes (is_staff() is the Phase 1 security-definer helper).
drop policy if exists "product_images_insert_staff" on storage.objects;
create policy "product_images_insert_staff"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_staff());

drop policy if exists "product_images_update_staff" on storage.objects;
create policy "product_images_update_staff"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_staff())
  with check (bucket_id = 'product-images' and public.is_staff());

drop policy if exists "product_images_delete_staff" on storage.objects;
create policy "product_images_delete_staff"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_staff());
