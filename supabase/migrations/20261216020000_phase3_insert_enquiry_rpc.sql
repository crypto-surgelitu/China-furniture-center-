-- Phase 3.2 fix: anon enquiries INSERT cannot use RETURNING (anon has no
-- SELECT grant on enquiries, by design), so submitEnquiry moves to a
-- security-definer RPC that inserts the row, writes the redacted audit row
-- and returns the id — one atomic call, no SELECT grant needed.
--
-- The function IS the insert policy now (RLS is bypassed by the definer):
-- it re-checks the boundary lengths, forces status = 'new' and verifies the
-- product reference is published. The CHECK constraints and the rate-limit
-- trigger still fire on the insert. Execute is granted to anon/authenticated
-- only — this is the public enquiry surface.

create or replace function public.insert_enquiry(
  p_name       text,
  p_email      text,
  p_phone      text,
  p_message    text,
  p_interest   text,
  p_product_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_name is null or length(btrim(p_name)) not between 1 and 120 then
    raise exception 'Invalid name' using errcode = 'P0001';
  end if;
  if p_phone is null or length(btrim(p_phone)) not between 7 and 30 then
    raise exception 'Invalid phone number' using errcode = 'P0001';
  end if;
  if p_message is null or length(btrim(p_message)) not between 1 and 3000 then
    raise exception 'Invalid message' using errcode = 'P0001';
  end if;
  if p_product_id is not null then
    if not exists (
      select 1 from public.products
      where id = p_product_id
        and status = 'published'
        and deleted_at is null
    ) then
      raise exception 'Product not found' using errcode = 'P0001';
    end if;
  end if;

  -- The rate-limit trigger (check_enquiry_rate_limit) still fires here and
  -- owns created_at; CHECK constraints still apply.
  insert into public.enquiries (name, email, phone, message, interest, product_id, status)
  values (btrim(p_name), p_email, btrim(p_phone), btrim(p_message), p_interest, p_product_id, 'new')
  returning id into v_id;

  -- Redacted audit row: identifiers only, never contact data.
  insert into public.audit_log (actor_id, action, entity_type, entity_id)
  values (auth.uid(), 'enquiry.insert', 'enquiries', v_id::text);

  return v_id;
end;
$$;

revoke execute on function public.insert_enquiry(text, text, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.insert_enquiry(text, text, text, text, text, uuid)
  to anon, authenticated;
