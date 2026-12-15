-- supabase/seed.sql — Phase 3.1 development seed data.
--
-- Clearly fake sample data for local/dev use only. NEVER run against
-- production (docs/DATABASE.md §7). Idempotent: safe to re-run; category
-- names update on conflict, all other rows insert only when missing.
--
-- Category names match DESIGN.md §7 and src/config/site.ts exactly.
-- Category slugs match the nav hrefs in src/config/site.ts
-- (/collections/home, /collections/office, /collections/outdoor) — the
-- 2026-12-15 audit H4 fix moved 'home-furniture' to 'home'
-- (docs/TASKS.md §7).
-- Settings values are the bracketed placeholders from DESIGN.md §11 —
-- literal business values land only after owner confirmation (AGENTS.md §2.4).
-- Image paths reference existing assets in public/images/ (relative, no
-- leading slash — Next.js public-folder convention).
-- Update when product-specific images are added.

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------

insert into public.categories (name, slug, sort_order) values
  ('Home Furniture', 'home', 1),
  ('Office Furniture', 'office', 2),
  ('Outdoor & More', 'outdoor', 3)
on conflict (slug) do update set name = excluded.name;

-- ---------------------------------------------------------------------------
-- Products (6 sample pieces; prices in KSh; no zero or negative values;
-- old_price is the struck-through former price, always above price)
-- ---------------------------------------------------------------------------

insert into public.products
  (category_id, name, slug, price, old_price, description, image_url,
   is_featured, is_published, status, availability, specification)
values
  ((select id from public.categories where slug = 'home'),
   'Sofa', 'sofa', 485000.00, 545000.00,
   'A generously proportioned three-seat sofa in a soft neutral weave.',
   'images/furniture-product-01.webp', true, true, 'published', 'in_stock',
   '{"dimensions":"210 x 90 x 78 cm","material":"Solid wood frame, woven fabric","colour":"Warm grey","seating_capacity":"3","finish":"Soft-touch weave"}'::jsonb),
  ((select id from public.categories where slug = 'home'),
   'Dining Table', 'dining-table', 320000.00, null,
   'A solid-wood dining table for six, finished with a smooth natural grain.',
   'images/furniture-product-02.webp', true, true, 'published', 'in_stock',
   '{"dimensions":"180 x 90 x 75 cm","material":"Solid hardwood","colour":"Natural oak","seating_capacity":"6","finish":"Satin lacquer"}'::jsonb),
  ((select id from public.categories where slug = 'home'),
   'Bed', 'bed', 265000.00, null,
   'A upholstered queen bed with a low profile headboard and clean lines.',
   'images/furniture-product-03.webp', true, true, 'published', 'in_stock',
   '{"dimensions":"160 x 200 x 110 cm","material":"Engineered wood, fabric headboard","colour":"Ivory","seating_capacity":null,"finish":"Upholstered"}'::jsonb),
  ((select id from public.categories where slug = 'office'),
   'Office Chair', 'office-chair', 85000.00, null,
   'An ergonomic task chair with adjustable height and lumbar support.',
   'images/furniture-product-04.webp', false, true, 'published', 'in_stock',
   '{"dimensions":"65 x 65 x 115 cm","material":"Mesh back, steel base","colour":"Charcoal","seating_capacity":"1","finish":"Matte"}'::jsonb),
  ((select id from public.categories where slug = 'outdoor'),
   'Outdoor Lounge', 'outdoor-lounge', 240000.00, 260000.00,
   'A weather-resistant outdoor lounge set for shaded terraces and gardens.',
   'images/furniture-product-05.webp', true, true, 'published', 'in_stock',
   '{"dimensions":"200 x 85 x 75 cm","material":"UV-treated rattan, powder-coated frame","colour":"Natural","seating_capacity":"3","finish":"Weatherproof"}'::jsonb),
  ((select id from public.categories where slug = 'office'),
   'Conference Table', 'conference-table', 180000.00, null,
   'A long boardroom table with cable channels and a durable work surface.',
   'images/furniture-product-06.webp', false, true, 'published', 'made_to_order',
   '{"dimensions":"240 x 100 x 75 cm","material":"Laminate on engineered wood","colour":"Walnut","seating_capacity":"8","finish":"Scratch-resistant"}'::jsonb)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Product images (one row per product; owner mapping to existing assets)
-- ---------------------------------------------------------------------------

insert into public.product_images (product_id, url, sort_order)
select p.id, v.url, 0
from (values
  ('sofa',             'images/furniture-product-01.webp'),
  ('dining-table',     'images/furniture-product-02.webp'),
  ('bed',              'images/furniture-product-03.webp'),
  ('office-chair',     'images/furniture-product-04.webp'),
  ('outdoor-lounge',   'images/furniture-product-05.webp'),
  ('conference-table', 'images/furniture-product-06.webp')
) as v(slug, url)
join public.products p on p.slug = v.slug
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Site settings: the single row (id = 1) with bracketed placeholders.
-- ---------------------------------------------------------------------------

insert into public.site_settings (id, address, phone, email, hours, whatsapp)
values (1, '[ADDRESS HERE]', '[PHONE HERE]', '[EMAIL HERE]', '[HOURS HERE]', '[WHATSAPP HERE]')
on conflict (id) do nothing;
