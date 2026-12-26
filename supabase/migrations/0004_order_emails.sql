-- Emails about orders. The database notes which emails are due; the website's server sends them.
-- An order never waits for, or fails because of, an email. Safe to run twice.
begin;

create table if not exists private.order_emails (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  attempts int not null default 0,
  sent_at timestamptz,
  unique (order_id, kind)                           -- each email goes out once per order
);
create index if not exists order_emails_waiting_idx on private.order_emails (id) where sent_at is null;
alter table private.order_emails enable row level security;

create or replace function private.note_order_emails() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_kinds text[] := '{}';
begin
  if tg_op = 'INSERT' then
    v_kinds := '{owner_new,placed}';
  else
    if new.payment_status is distinct from old.payment_status then
      if new.payment_status = 'submitted' then v_kinds := v_kinds || 'owner_paid'::text; end if;
      if new.payment_status = 'refunded' then v_kinds := v_kinds || 'refunded'::text; end if;
    end if;
    if new.status is distinct from old.status then
      if new.status in ('confirmed', 'shipped', 'cancelled') then v_kinds := v_kinds || new.status; end if;
      if new.status = 'packed' and new.fulfilment = 'pickup' then v_kinds := v_kinds || 'ready'::text; end if;
    end if;
  end if;
  insert into private.order_emails (order_id, kind) select new.id, unnest(v_kinds) on conflict do nothing;
  return null;
end $$;
revoke execute on function private.note_order_emails() from public, anon, authenticated;

drop trigger if exists note_order_emails on public.orders;
create trigger note_order_emails after insert or update of status, payment_status on public.orders
  for each row execute function private.note_order_emails();

-- Hands over the emails that are due. One that isn't reported as sent is handed over again after 10 minutes.
create or replace function public.claim_order_emails() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_result jsonb;
begin
  with due as (
    select id from private.order_emails
    where sent_at is null and attempts < 20 and created_at > now() - interval '20 hours'
      and (claimed_at is null or claimed_at < now() - interval '10 minutes')
    order by id limit 10 for update skip locked
  ), claimed as (
    update private.order_emails e set claimed_at = now(), attempts = attempts + 1
    from due where e.id = due.id returning e.id, e.kind, e.order_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'kind', c.kind, 'email', u.email,
    'order', private.order_view(o) || jsonb_build_object(
      'phone', o.phone, 'address', o.address, 'state', o.state, 'pincode', o.pincode,
      'note', o.customer_note, 'upi_ref', o.upi_ref)) order by c.id), '[]')
  into v_result
  from claimed c join public.orders o on o.id = c.order_id left join auth.users u on u.id = o.user_id;
  return v_result;
end $$;

create or replace function public.finish_order_email(p_id bigint) returns void
language sql security definer set search_path = '' as $$
  update private.order_emails set sent_at = now() where id = p_id
$$;

-- These return addresses and phone numbers, so only the website's server, with the secret key, may call them.
revoke execute on function public.claim_order_emails(), public.finish_order_email(bigint) from public, anon, authenticated;
grant execute on function public.claim_order_emails(), public.finish_order_email(bigint) to service_role;

commit;
