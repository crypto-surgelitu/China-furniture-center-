-- Phase 3.2 security remediation (security-risk-assessor run, one pass):
--
-- C-1 (CRITICAL): the enquiry rate limit only counted the canonical phone
--   key (enquiries.contact_key = last 9 phone digits). The email address was
--   never counted because the generated column's COALESCE fallback was dead
--   code (phone is NOT NULL): the same email with different phone numbers
--   bypassed the 5-per-10-minute quota completely. The trigger now enforces
--   the quota on BOTH keys: the canonical phone key AND (when supplied) the
--   normalised email address (lower(btrim(email))), with one advisory lock
--   per key (separate hash seeds so the two key domains cannot collide
--   inside the advisory-lock namespace). Each key allows 5 inserts per
--   10 minutes per contact key; exceeding either limit rejects the insert.
--
-- M-2 (MEDIUM): record_enquiry_event() now verifies the enquiry exists for
--   EVERY event (including calls with p_email_status IS NULL, which
--   previously could write an audit row for a non-existent enquiry), and
--   'enquiry.status' is removed from the allowlist: staff status changes are
--   audited transactionally by the audit_enquiry_status_changes trigger, so
--   letting the RPC write a second, before/after-less row for the same event
--   only polluted the trail.
--
-- Idempotent; no DROP COLUMN / no ALTER TYPE.

-- ---------------------------------------------------------------------------
-- 1. C-1: index for the email-side window count
-- ---------------------------------------------------------------------------

create index if not exists enquiries_email_key_created_idx
  on public.enquiries (lower(btrim(email)), created_at desc);

-- ---------------------------------------------------------------------------
-- 2. C-1: dual-key rate-limit trigger
-- ---------------------------------------------------------------------------

create or replace function public.check_enquiry_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone_key text;
  v_email_key text;
begin
  -- The database owns the timestamp (docs/TASKS.md §7 M1).
  new.created_at := now();

  -- Canonical phone key: last 9 digits (so 0712… and +254712… unify).
  v_phone_key := right(regexp_replace(new.phone, '\D', '', 'g'), 9);
  if length(v_phone_key) < 7 then
    raise exception 'A valid phone number is required.'
      using errcode = 'P0001';
  end if;

  -- Email key is optional (the form accepts enquiries without email).
  v_email_key := nullif(lower(btrim(coalesce(new.email, ''))), '');

  -- Lock order is always phone then email, and the lock key is exactly the
  -- predicate of its count. Seed 1 = phone domain, seed 2 = email domain, so
  -- a phone key and an email key can never share an advisory lock by
  -- accidental hash collision.
  perform pg_advisory_xact_lock(hashtextextended(v_phone_key, 1));

  if (
    select count(*)
    from public.enquiries e
    where e.contact_key = v_phone_key
      and e.created_at > now() - interval '10 minutes'
  ) >= 5 then
    raise exception 'Too many enquiries. Please wait 10 minutes or contact us directly.'
      using errcode = 'P0001';
  end if;

  if v_email_key is not null then
    perform pg_advisory_xact_lock(hashtextextended(v_email_key, 2));

    if (
      select count(*)
      from public.enquiries e
      where lower(btrim(e.email)) = v_email_key
        and e.created_at > now() - interval '10 minutes'
    ) >= 5 then
      raise exception 'Too many enquiries. Please wait 10 minutes or contact us directly.'
        using errcode = 'P0001';
    end if;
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

-- ---------------------------------------------------------------------------
-- 3. M-2: record_enquiry_event — existence check for every event,
--    'enquiry.status' removed from the allowlist
-- ---------------------------------------------------------------------------

create or replace function public.record_enquiry_event(
  p_enquiry_id   uuid,
  p_action       text,
  p_email_status text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actions  text[] := array[
    'enquiry.insert',
    'enquiry.email.sent',
    'enquiry.email.delivered',
    'enquiry.email.bounced',
    'enquiry.email.spam_reported',
    'enquiry.email.engaged'
  ];
  v_statuses text[] := array['sent', 'delivered', 'bounced', 'spam_reported', 'engaged'];
begin
  if not (p_action = any (v_actions)) then
    raise exception 'Unknown enquiry event' using errcode = 'P0001';
  end if;

  if p_email_status is not null and not (p_email_status = any (v_statuses)) then
    raise exception 'Unknown email status' using errcode = 'P0001';
  end if;

  -- Audit rows must always reference an existing enquiry, whether or not the
  -- call also changes email_status.
  if not exists (select 1 from public.enquiries where id = p_enquiry_id) then
    raise exception 'Enquiry not found' using errcode = 'P0001';
  end if;

  if p_email_status is not null then
    update public.enquiries
       set email_status = p_email_status
     where id = p_enquiry_id;
  end if;

  insert into public.audit_log (actor_id, action, entity_type, entity_id)
  values (auth.uid(), p_action, 'enquiries', p_enquiry_id::text);
end;
$$;

revoke execute on function public.record_enquiry_event(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.record_enquiry_event(uuid, text, text)
  to service_role;
