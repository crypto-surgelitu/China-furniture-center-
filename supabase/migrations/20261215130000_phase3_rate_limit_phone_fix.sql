-- Phase 3.1 audit remediation follow-up: unify phone variants in the
-- enquiry rate limit using the last 9 digits (Kenyan numbers: a leading 0 or
-- the 254 country code must count as the same number) — completes the M8
-- normalisation fix from 20261215103000_phase3_audit_fixes.
--
-- Idempotent; no DROP COLUMN / ALTER TYPE.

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
  v_phone_norm := right(regexp_replace(new.phone, '\D', '', 'g'), 9);
  perform pg_advisory_xact_lock(hashtextextended(v_phone_norm, 1));

  if (
    select count(*)
    from public.enquiries e
    where e.created_at > now() - interval '10 minutes'
      and (
        (v_email_norm is not null and lower(btrim(e.email)) = v_email_norm)
        or right(regexp_replace(e.phone, '\D', '', 'g'), 9) = v_phone_norm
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

-- Replace the phone expression index with the last-9-digits form so the
-- window count stays index-served.
drop index if exists public.enquiries_phone_digits_created_idx;
create index if not exists enquiries_phone_digits_created_idx
  on public.enquiries (right(regexp_replace(phone, '\D', '', 'g'), 9), created_at desc);
