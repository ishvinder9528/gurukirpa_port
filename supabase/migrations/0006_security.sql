-- Stronger protection for ordering. Needs 0003. Safe to run twice.
begin;

-- Attempt limits go by the visitor's internet address. The first x-forwarded-for value can be made up by the visitor;
-- Supabase's network (Cloudflare) sets cf-connecting-ip itself and refuses requests that try to fake it.
create or replace function private.client_ip() returns text
language sql stable set search_path = '' as $$
  select coalesce(
    nullif(trim(h ->> 'cf-connecting-ip'), ''),
    nullif(trim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''),
    'unknown')
  from (select nullif(current_setting('request.headers', true), '')::json as h) x
$$;

-- The admin signs in with email and password. (An earlier draft of this file also asked for an app code; this removes it.)
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- Ordering needs a Google login, and one person can't hold much stock without paying.
create or replace function public.place_order(
  p_request_id uuid, p_items jsonb, p_customer jsonb, p_fulfilment text, p_expected_total int
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_order public.orders; v_view jsonb;
begin
  if v_user is null
    or not (exists (select 1 from auth.identities where user_id = v_user and provider = 'google') or private.is_admin())
  then raise exception 'LOGIN_REQUIRED'; end if;
  perform private.lock_stock();

  select * into v_order from public.orders where request_id = p_request_id;
  if found and v_order.user_id is distinct from v_user then raise exception 'BAD_REQUEST'; end if;
  if not found and exists (
    select 1 from (
      select
        count(*) filter (where status = 'pending_payment' and payment_status = 'unpaid' and expires_at > now()) as unpaid,
        count(*) filter (where status = 'pending_payment' and (payment_status = 'submitted' or expires_at > now())) as waiting,
        count(*) filter (where created_at > now() - interval '1 day') as today
      from public.orders where user_id = v_user
    ) n where unpaid >= 3 or waiting >= 6 or today >= 15
  ) then raise exception 'TOO_MANY_ORDERS'; end if;

  v_view := private.create_order(p_request_id, p_items, p_customer, p_fulfilment, p_expected_total);
  update public.orders set user_id = v_user where request_id = p_request_id and user_id is null;
  return v_view;
end $$;

-- If this project's login tables differ from what the rules above expect, stop here and change nothing.
do $$ begin
  perform private.is_admin(), private.client_ip();
  perform 1 from auth.identities where provider = 'google' limit 1;
end $$;

commit;
