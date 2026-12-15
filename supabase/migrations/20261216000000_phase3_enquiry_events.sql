-- Phase 3.2 support: enquiry email tracking + redacted event audit RPC.
--
-- 1. email_status column: Brevo webhook events map here (the workflow status
--    stays new/contacted/closed per DESIGN.md §9 — owner decision recorded in
--    docs/TASKS.md §7 / docs/DECISIONS.md).
-- 2. record_enquiry_event(): the ONLY writer of enquiry audit rows — stores
--    identifiers only (no name/email/phone/message, per the Phase 3.1
--    redaction decision). Execute is granted to service_role only: the webhook
--    handler and submitEnquiry call it server-side, never the browser.
--
-- Idempotent; additive only; no DROP COLUMN / no ALTER TYPE.

alter table public.enquiries
  add column if not exists email_status text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'enquiries_email_status_check'
      and conrelid = 'public.enquiries'::regclass
  ) then
    alter table public.enquiries
      add constraint enquiries_email_status_check
      check (email_status is null or email_status in ('sent', 'delivered', 'bounced', 'spam_reported', 'engaged'));
  end if;
end;
$$;

create index if not exists enquiries_email_status_idx
  on public.enquiries (email_status);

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

  if p_email_status is not null then
    if not (p_email_status = any (v_statuses)) then
      raise exception 'Unknown email status' using errcode = 'P0001';
    end if;
    update public.enquiries
       set email_status = p_email_status
     where id = p_enquiry_id;
    if not found then
      raise exception 'Enquiry not found' using errcode = 'P0001';
    end if;
  end if;

  -- Identifiers only: never contact data or message content.
  insert into public.audit_log (actor_id, action, entity_type, entity_id)
  values (auth.uid(), p_action, 'enquiries', p_enquiry_id::text);
end;
$$;

revoke execute on function public.record_enquiry_event(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.record_enquiry_event(uuid, text, text)
  to service_role;
