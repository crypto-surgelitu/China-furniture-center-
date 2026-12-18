-- Phase 9.6c: staff delete on enquiries (spam purge).
--
-- Policy-only schema change (no columns, tables, constraints or indexes).
-- The DELETE grant is part of the same access rule: the live `authenticated`
-- role has SELECT/UPDATE on public.enquiries but no DELETE grant (the default
-- grants were revoked in 20261215093128_phase3_schema_extensions), so a
-- DELETE policy alone would still be rejected with 42501 before RLS runs.
-- Staff only — `public.is_staff()` mirrors enquiries_staff_update.
--
-- Idempotent so a later db push can re-run it safely.

drop policy if exists "enquiries_staff_delete" on public.enquiries;

create policy "enquiries_staff_delete"
  on public.enquiries
  for delete
  to authenticated
  using (public.is_staff());

grant delete on public.enquiries to authenticated;
