-- Phase 3.2 follow-up: extend the enquiry-event allowlist with the staff
-- status change ("enquiry.status") used by updateEnquiryStatus. The function
-- is re-created with the same security posture: security definer, pinned
-- search_path, execute granted to service_role only, redacted audit payloads.
-- Idempotent; no DROP COLUMN / no ALTER TYPE.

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
    'enquiry.status',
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

  insert into public.audit_log (actor_id, action, entity_type, entity_id)
  values (auth.uid(), p_action, 'enquiries', p_enquiry_id::text);
end;
$$;

revoke execute on function public.record_enquiry_event(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.record_enquiry_event(uuid, text, text)
  to service_role;
