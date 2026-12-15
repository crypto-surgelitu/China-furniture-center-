-- Phase 3.1 security remediation: fixes every HIGH/MEDIUM finding from the
-- 2026-12-15 security-risk-assessor run (one run, owner protocol):
--   H1: audit_log must not store contact values or free-text copy
--       (site_settings → changed column names only; products/categories →
--       whitelisted fields, no description/specification).
--   M1: single canonical rate-limit key (last-9 phone digits, stored as a
--       generated contact_key column) with one advisory lock — lock key and
--       count predicate are now provably identical.
--   M2: status and is_published must agree (consistency constraint) and the
--       public read policies use status = 'published' per docs/DATABASE.md.
--   M3: staff INSERT/DELETE on site_settings revoked; modify policy narrowed
--       to FOR UPDATE (the single row is update-only).
--   M4: enquiries email format + phone length checks; the rate-limit trigger
--       rejects contacts that normalise to fewer than 7 digits.
-- LOW findings are deferred to the Phase 3 final cleanup pass
-- (docs/TASKS.md §7). Idempotent; no DROP COLUMN / no ALTER TYPE.

-- ---------------------------------------------------------------------------
-- 1. H1: redact audit snapshots
-- ---------------------------------------------------------------------------

create or replace function public.audit_table_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entity_id text;
  v_action    text;
  v_before    jsonb := null;
  v_after     jsonb := null;
  v_changed   jsonb;
begin
  -- Product/category snapshots exclude free-text copy (description,
  -- specification): the trail stores identifiers and state, never content
  -- (docs/DATABASE.md §3.7).
  if tg_op = 'DELETE' then
    v_entity_id := old.id::text;
    v_action    := tg_table_name || '.delete';
    if tg_table_name = 'site_settings' then
      v_before := jsonb_build_object(
        'changed_columns', '["address","phone","email","hours","whatsapp"]'::jsonb
      );
    else
      v_before := to_jsonb(old) - 'description' - 'specification';
    end if;
    insert into public.audit_log (actor_id, action, entity_type, entity_id, before_data)
    values (auth.uid(), v_action, tg_table_name, v_entity_id, v_before);
    return old;
  elsif tg_op = 'UPDATE' then
    v_entity_id := new.id::text;
    v_action    := tg_table_name || '.update';
    if tg_table_name = 'site_settings' then
      -- Settings columns hold contact data: record only WHICH columns
      -- changed, never their values.
      select coalesce(jsonb_agg(k order by k), '[]'::jsonb)
        into v_changed
      from (
        select e.k
        from jsonb_each_text(to_jsonb(new) - 'id' - 'created_at' - 'updated_at') e(k, v)
        where e.v is distinct from ((to_jsonb(old)) ->> e.k)
      ) t;
      v_before := jsonb_build_object('changed_columns', v_changed);
    else
      v_before := to_jsonb(old) - 'description' - 'specification';
      v_after  := to_jsonb(new) - 'description' - 'specification';
    end if;
    insert into public.audit_log (actor_id, action, entity_type, entity_id, before_data, after_data)
    values (auth.uid(), v_action, tg_table_name, v_entity_id, v_before, v_after);
    return new;
  else
    v_entity_id := new.id::text;
    v_action    := tg_table_name || '.insert';
    if tg_table_name = 'site_settings' then
      v_after := jsonb_build_object(
        'changed_columns', '["address","phone","email","hours","whatsapp"]'::jsonb
      );
    else
      v_after := to_jsonb(new) - 'description' - 'specification';
    end if;
    insert into public.audit_log (actor_id, action, entity_type, entity_id, after_data)
    values (auth.uid(), v_action, tg_table_name, v_entity_id, v_after);
    return new;
  end if;
end;
$$;

revoke execute on function public.audit_table_change()
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. M2: status and is_published must agree; public reads key on status
-- ---------------------------------------------------------------------------

update public.products
set status = case when is_published then 'published' else 'draft' end
where (status = 'published') <> is_published;

do $$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'products_status_matches_published_check'
                   and conrelid = 'public.products'::regclass) then
    alter table public.products
      add constraint products_status_matches_published_check
      check ((status = 'published') = is_published);
  end if;
end;
$$;

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
  on public.products for select to anon, authenticated
  using (status = 'published' and deleted_at is null);

drop policy if exists "product_images_public_read" on public.product_images;
create policy "product_images_public_read"
  on public.product_images for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id
        and p.status = 'published'
        and p.deleted_at is null
    )
  );

-- ---------------------------------------------------------------------------
-- 3. M3: site_settings is update-only for staff
-- ---------------------------------------------------------------------------

drop policy if exists "Staff can modify site settings" on public.site_settings;
create policy "Staff can modify site settings"
  on public.site_settings for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

revoke insert, delete on public.site_settings from authenticated;

-- ---------------------------------------------------------------------------
-- 4. M4: enquiry contact checks (the only anonymous write surface)
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'enquiries_email_format_check'
                   and conrelid = 'public.enquiries'::regclass) then
    alter table public.enquiries
      add constraint enquiries_email_format_check
      check (
        email is null or (
          length(btrim(email)) between 3 and 254
          and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
        )
      );
  end if;
  if not exists (select 1 from pg_constraint
                 where conname = 'enquiries_phone_length_check'
                   and conrelid = 'public.enquiries'::regclass) then
    alter table public.enquiries
      add constraint enquiries_phone_length_check
      check (length(btrim(phone)) between 7 and 30);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. M1: canonical contact key for the rate limit
-- ---------------------------------------------------------------------------

alter table public.enquiries
  add column if not exists contact_key text generated always as (
    coalesce(right(regexp_replace(phone, '\D', '', 'g'), 9), lower(btrim(email)))
  ) stored;

create index if not exists enquiries_contact_key_created_idx
  on public.enquiries (contact_key, created_at desc);

-- The canonical contact_key index serves the window count; the two
-- per-field expression indexes are now redundant.
drop index if exists public.enquiries_email_norm_created_idx;
drop index if exists public.enquiries_phone_digits_created_idx;

create or replace function public.check_enquiry_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contact_key text;
begin
  -- The database owns the timestamp (docs/TASKS.md §7 M1).
  new.created_at := now();

  v_contact_key := right(regexp_replace(new.phone, '\D', '', 'g'), 9);

  -- Junk contact data must not collapse into one shared counter.
  if length(v_contact_key) < 7 then
    raise exception 'A valid phone number is required.'
      using errcode = 'P0001';
  end if;

  -- One lock key, and the count below uses exactly that key.
  perform pg_advisory_xact_lock(hashtextextended(v_contact_key, 1));

  if (
    select count(*)
    from public.enquiries e
    where e.contact_key = v_contact_key
      and e.created_at > now() - interval '10 minutes'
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
