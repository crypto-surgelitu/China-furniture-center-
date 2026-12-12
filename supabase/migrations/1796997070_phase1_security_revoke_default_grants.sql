-- Phase 1 security remediation: revoke platform default table privileges
--
-- Owner-approved 2026-12-11 after the one-time security-risk-assessor report
-- (CRITICAL C1/C2). The Supabase platform default grants gave anon and
-- authenticated full table privileges (arwdDxtm) on every table in public,
-- including TRUNCATE, which Row Level Security does not govern: an anonymous
-- caller could wipe the catalogue and enquiry PII. Verified live before this
-- migration: has_table_privilege('anon','public.enquiries','TRUNCATE') = true.
--
-- This migration revokes everything from the API roles and re-grants only the
-- minimal surface the Phase-1 design needs, then resets the schema-level
-- default ACLs so future tables do not inherit the broad grants.
-- RLS remains the row-level boundary; the privilege layer is now the first.
--
-- Related: 1796996240_phase1_core_schema.sql (not edited, per AGENTS.md §8).

-- 1. Remove every platform-default privilege on the four Phase-1 tables.
revoke all on public.categories, public.products, public.enquiries,
  public.admin_users from anon, authenticated;

-- 2. Re-grant the minimal surface (docs/DATABASE.md §5, Phase-1 applied matrix):
--    - categories/products: read-only for the public catalogue
--    - enquiries: anonymous insert only; staff read + update
--    - admin_users: staff read only
grant select on public.categories, public.products to anon, authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, update on public.enquiries to authenticated;
grant select on public.admin_users to authenticated;

-- 3. Default ACLs: stop future tables in public (e.g. Phase-2 audit_log,
--    site_settings, product_images) from auto-granting anon/authenticated
--    full privileges. Covers objects created by the MCP/migration tooling
--    (role postgres, which runs Supabase MCP apply_migration).
--
--    NOTE: the MCP connection (postgres) cannot alter default privileges for
--    role supabase_admin (`42501: permission denied to change default
--    privileges` - statement removed from this migration and re-verified).
--    Mitigation for tables created by dashboard-initiated migrations:
--    every future migration must start with its own explicit
--    `revoke all ... from anon, authenticated` after creating tables.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
