-- Customers must sign in to order. Browsing, tracking and paying for an order need no login.
-- Safe to run twice.
begin;

alter table public.orders add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists orders_user_id_idx on public.orders (user_id, created_at desc);

-- The tested order function stays as it is, but moves where visitors can't call it.
do $$
begin
  if to_regprocedure('private.create_order(uuid, jsonb, jsonb, text, int)') is null then
    alter function public.place_order(uuid, jsonb, jsonb, text, int) set schema private;
    alter function private.place_order(uuid, jsonb, jsonb, text, int) rename to create_order;
  end if;
end $$;
revoke execute on function private.create_order(uuid, jsonb, jsonb, text, int) from public, anon, authenticated;

create or replace function public.place_order(
  p_request_id uuid, p_items jsonb, p_customer jsonb, p_fulfilment text, p_expected_total int
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_order public.orders; v_view jsonb;
begin
  if v_user is null then raise exception 'LOGIN_REQUIRED'; end if;
  perform private.lock_stock();

  select * into v_order from public.orders where request_id = p_request_id;
  if found and v_order.user_id is distinct from v_user then raise exception 'BAD_REQUEST'; end if;
  if not found and (
    select count(*) >= 3 from public.orders
    where user_id = v_user and status = 'pending_payment' and payment_status = 'unpaid' and expires_at > now()
  ) then raise exception 'TOO_MANY_ORDERS'; end if;

  v_view := private.create_order(p_request_id, p_items, p_customer, p_fulfilment, p_expected_total);
  update public.orders set user_id = v_user where request_id = p_request_id and user_id is null;
  return v_view;
end $$;

-- The signed-in customer's own orders, newest first.
create or replace function public.my_orders() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.order_view(o) || jsonb_build_object('phone', o.phone) order by o.created_at desc), '[]')
  from (
    select * from public.orders where user_id = auth.uid() order by created_at desc limit 50
  ) o
$$;

revoke execute on function public.place_order(uuid, jsonb, jsonb, text, int), public.my_orders() from public, anon, authenticated;
-- Visitors may call place_order, but only get the LOGIN_REQUIRED answer.
grant execute on function public.place_order(uuid, jsonb, jsonb, text, int) to anon, authenticated;
grant execute on function public.my_orders() to authenticated;

commit;
