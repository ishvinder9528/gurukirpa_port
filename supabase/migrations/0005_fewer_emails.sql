-- Only three order emails: to the owner and the customer when an order is placed, and to the customer when it is delivered
-- (or collected from the shop). Needs 0004. Safe to run twice.
create or replace function private.note_order_emails() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into private.order_emails (order_id, kind) values (new.id, 'owner_new'), (new.id, 'placed') on conflict do nothing;
  elsif new.status = 'delivered' and old.status is distinct from new.status then
    insert into private.order_emails (order_id, kind) values (new.id, 'delivered') on conflict do nothing;
  end if;
  return null;
end $$;
