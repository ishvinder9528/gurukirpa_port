-- GuruKirpa Collection shop database.
-- Run once: Supabase dashboard > SQL Editor > paste this whole file > Run.
-- It runs as one transaction, so if anything fails nothing is changed.
-- All money is in whole rupees.

begin;

create schema if not exists private;
revoke all on schema private from public;

-- Tables ---------------------------------------------------------------------

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.categories (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  group_title text not null,
  description text not null default '',
  tag text,
  image_path text,
  sort int not null default 0,
  visible boolean not null default true
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(name) between 2 and 120),
  category_slug text not null references public.categories (slug) on update cascade,
  description text not null default '',
  fabric text,
  stitching text check (stitching in ('stitched', 'unstitched')),
  price int check (price > 0),                 -- empty means "Ask on WhatsApp"
  sale_price int check (sale_price > 0),
  visible boolean not null default false,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  constraint sale_below_price check (sale_price is null or (price is not null and sale_price < price))
);
create index on public.products (category_slug);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null,
  sort int not null default 0
);
create index on public.product_images (product_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size text not null default '',
  colour text not null default '',
  stock int not null default 0 check (stock >= 0),
  unique (product_id, size, colour)
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  charge int not null check (charge >= 0),
  pincode_prefixes text[] not null default '{}',   -- longest match wins, checked before states
  states text[] not null default '{}',
  is_default boolean not null default false         -- everywhere else in India
);
create unique index one_default_zone on public.delivery_zones (is_default) where is_default;

create table public.settings (
  id boolean primary key default true check (id),   -- only one row can exist
  upi_id text check (upi_id ~ '^[A-Za-z0-9._-]+@[A-Za-z0-9.-]+$'),
  upi_name text not null default 'GuruKirpa Collection',
  free_delivery_above int check (free_delivery_above > 0),
  pickup_enabled boolean not null default true,
  hold_hours int not null default 24 check (hold_hours between 1 and 168)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  request_id uuid not null unique,                  -- stops a double tap creating two orders
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'submitted', 'received', 'refunded')),
  upi_ref text,
  fulfilment text not null check (fulfilment in ('delivery', 'pickup')),
  customer_name text not null,
  phone text not null,
  address text,
  city text,
  state text,
  pincode text,
  customer_note text,
  subtotal int not null check (subtotal > 0),
  delivery_charge int not null check (delivery_charge >= 0),
  total int not null,
  courier text,
  tracking_number text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint total_adds_up check (total = subtotal + delivery_charge)
);
create index on public.orders (created_at desc);
create index on public.orders (phone);
create index on public.orders (expires_at) where status = 'pending_payment';

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  name text not null,
  size text not null,
  colour text not null,
  image_path text,
  unit_price int not null,
  quantity int not null check (quantity > 0)
);
create index on public.order_items (order_id);

create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);

-- Internal helpers -----------------------------------------------------------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
end $$;

-- Counts one attempt and says whether the caller is still within the hourly limit.
create function private.allow(p_key text, p_max int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_hits int;
begin
  insert into private.rate_limits as r (key, window_start)
  values (p_key, date_trunc('hour', now()))
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;

create function private.client_ip() returns text
language sql stable set search_path = '' as $$
  select coalesce(
    nullif(trim(split_part(
      nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1)), ''),
    'unknown')
$$;

-- 10-digit Indian mobile number, or null.
create function private.clean_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select substring(regexp_replace(coalesce(p, ''), '[\s()-]', '', 'g') from '^(?:\+?91|0)?([6-9][0-9]{9})$')
$$;

-- Null means we don't deliver there yet.
create function private.delivery_charge(p_state text, p_pincode text, p_subtotal int) returns int
language plpgsql stable security definer set search_path = '' as $$
declare v_charge int; v_free int;
begin
  select z.charge into v_charge
  from public.delivery_zones z, unnest(z.pincode_prefixes) prefix
  where prefix <> '' and starts_with(p_pincode, prefix)
  order by length(prefix) desc limit 1;

  if v_charge is null then
    select z.charge into v_charge
    from public.delivery_zones z, unnest(z.states) s
    where lower(trim(s)) = lower(trim(p_state))
    order by z.charge desc limit 1;
  end if;

  if v_charge is null then
    select z.charge into v_charge from public.delivery_zones z where z.is_default;
  end if;

  select s.free_delivery_above into v_free from public.settings s;
  if v_charge is not null and p_subtotal >= v_free then return 0; end if;
  return v_charge;
end $$;

create function private.return_stock(p_order uuid) returns void
language sql security definer set search_path = '' as $$
  update public.product_variants v
  set stock = v.stock + i.quantity
  from public.order_items i
  where i.order_id = p_order and i.variant_id = v.id
$$;

-- One lock for everything that changes stock through an order. Simple and safe for one shop.
create function private.lock_stock() returns void
language sql set search_path = '' as $$ select pg_advisory_xact_lock(7302033133) $$;

create function private.cancel_expired() returns int
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_count int := 0;
begin
  for v_id in
    update public.orders set status = 'cancelled'
    where status = 'pending_payment' and payment_status = 'unpaid' and expires_at < now()
    returning id
  loop
    perform private.return_stock(v_id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- What a customer may see about an order. No address, because tracking needs only number + phone.
create function private.order_view(o public.orders) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number', o.number, 'status', o.status, 'payment_status', o.payment_status,
    'fulfilment', o.fulfilment, 'customer_name', o.customer_name, 'city', o.city,
    'subtotal', o.subtotal, 'delivery_charge', o.delivery_charge, 'total', o.total,
    'courier', o.courier, 'tracking_number', o.tracking_number,
    'created_at', o.created_at, 'expires_at', o.expires_at,
    'upi_id', s.upi_id, 'upi_name', s.upi_name,
    'items', (
      select jsonb_agg(jsonb_build_object(
        'name', i.name, 'size', i.size, 'colour', i.colour, 'image_path', i.image_path,
        'unit_price', i.unit_price, 'quantity', i.quantity) order by i.name, i.size, i.colour)
      from public.order_items i where i.order_id = o.id))
  from public.settings s
$$;

-- Functions the website calls ------------------------------------------------

create function public.get_delivery_charge(p_state text, p_pincode text, p_subtotal int) returns int
language sql stable security definer set search_path = '' as $$
  select private.delivery_charge(p_state, p_pincode, p_subtotal)
$$;

-- p_items: [{"variant_id": "...", "quantity": 1}]
-- p_customer: name, phone, address, city, state, pincode, note
-- p_expected_total: the total the customer saw. If it has changed, the order is refused.
create function public.place_order(
  p_request_id uuid, p_items jsonb, p_customer jsonb, p_fulfilment text, p_expected_total int
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_settings public.settings;
  v_name text := trim(coalesce(p_customer ->> 'name', ''));
  v_phone text := private.clean_phone(p_customer ->> 'phone');
  v_address text := trim(coalesce(p_customer ->> 'address', ''));
  v_city text := trim(coalesce(p_customer ->> 'city', ''));
  v_state text := trim(coalesce(p_customer ->> 'state', ''));
  v_pincode text := trim(coalesce(p_customer ->> 'pincode', ''));
  v_note text := nullif(trim(coalesce(p_customer ->> 'note', '')), '');
  v_line record;
  v_lines int := 0;
  v_subtotal int := 0;
  v_delivery int := 0;
begin
  if p_request_id is null then raise exception 'BAD_REQUEST'; end if;
  perform private.lock_stock();

  select * into v_order from public.orders where request_id = p_request_id;
  if found then return private.order_view(v_order); end if;

  select * into v_settings from public.settings;
  if v_settings.upi_id is null then raise exception 'PAYMENTS_NOT_READY'; end if;

  if length(v_name) not between 2 and 80 then raise exception 'BAD_NAME'; end if;
  if v_phone is null then raise exception 'BAD_PHONE'; end if;
  if length(v_note) > 300 then raise exception 'NOTE_TOO_LONG'; end if;
  if p_fulfilment = 'delivery' then
    if length(v_address) not between 8 and 300 or length(v_city) not between 2 and 80
      or length(v_state) not between 2 and 60 then raise exception 'BAD_ADDRESS'; end if;
    if v_pincode !~ '^[1-9][0-9]{5}$' then raise exception 'BAD_PINCODE'; end if;
  elsif p_fulfilment is distinct from 'pickup' or not v_settings.pickup_enabled then
    raise exception 'BAD_FULFILMENT';
  end if;

  if not private.allow('order-ip:' || private.client_ip(), 20)
    or (select count(*) >= 3 from public.orders
        where phone = v_phone and status = 'pending_payment' and payment_status = 'unpaid' and expires_at > now())
  then raise exception 'TOO_MANY_ORDERS'; end if;

  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'BAD_ITEMS';
  end if;

  perform private.cancel_expired();

  insert into public.orders (
    number, request_id, fulfilment, customer_name, phone, address, city, state, pincode, customer_note,
    subtotal, delivery_charge, total, expires_at)
  values (
    'GK' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), p_request_id, p_fulfilment,
    v_name, v_phone,
    case when p_fulfilment = 'delivery' then v_address end, case when p_fulfilment = 'delivery' then v_city end,
    case when p_fulfilment = 'delivery' then v_state end, case when p_fulfilment = 'delivery' then v_pincode end,
    v_note, 1, 0, 1, now() + make_interval(hours => v_settings.hold_hours))
  returning * into v_order;

  for v_line in
    select r.variant_id, r.quantity, v.stock, v.size, v.colour, p.id as product_id, p.name,
      coalesce(p.sale_price, p.price) as unit_price,
      (select i.path from public.product_images i where i.product_id = p.id order by i.sort, i.id limit 1) as image_path
    from (
      select x.variant_id, sum(x.quantity)::bigint as quantity, min(x.quantity) as smallest
      from jsonb_to_recordset(p_items) as x (variant_id uuid, quantity int)
      group by x.variant_id
    ) r
    left join public.product_variants v on v.id = r.variant_id
    left join public.products p on p.id = v.product_id and p.visible
      and exists (select 1 from public.categories c where c.slug = p.category_slug and c.visible)
    where true
  loop
    if v_line.quantity is null or v_line.quantity not between 1 and 10 then raise exception 'BAD_QUANTITY'; end if;
    if v_line.product_id is null or v_line.unit_price is null then
      raise exception 'ITEM_UNAVAILABLE' using detail = coalesce(v_line.variant_id::text, '');
    end if;
    if v_line.stock < v_line.quantity then
      raise exception 'OUT_OF_STOCK' using detail = v_line.variant_id::text;
    end if;

    update public.product_variants set stock = stock - v_line.quantity where id = v_line.variant_id;
    insert into public.order_items (order_id, product_id, variant_id, name, size, colour, image_path, unit_price, quantity)
    values (v_order.id, v_line.product_id, v_line.variant_id, v_line.name, v_line.size, v_line.colour,
      v_line.image_path, v_line.unit_price, v_line.quantity);
    v_subtotal := v_subtotal + v_line.unit_price * v_line.quantity;
    v_lines := v_lines + 1;
  end loop;
  if v_lines = 0 or exists (
    select 1 from jsonb_to_recordset(p_items) as x (variant_id uuid, quantity int)
    where x.quantity is null or x.quantity < 1
  ) then raise exception 'BAD_QUANTITY'; end if;

  if p_fulfilment = 'delivery' then
    v_delivery := private.delivery_charge(v_state, v_pincode, v_subtotal);
    if v_delivery is null then raise exception 'NO_DELIVERY'; end if;
  end if;
  if p_expected_total is distinct from v_subtotal + v_delivery then
    raise exception 'TOTAL_CHANGED' using detail = (v_subtotal + v_delivery)::text;
  end if;

  update public.orders
  set subtotal = v_subtotal, delivery_charge = v_delivery, total = v_subtotal + v_delivery
  where id = v_order.id returning * into v_order;
  return private.order_view(v_order);
end $$;

-- Null means no match. It isn't an error, because an error would undo the attempt counter.
create function public.track_order(p_number text, p_phone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders; v_number text := upper(trim(p_number));
begin
  if not private.allow('track-ip:' || private.client_ip(), 60)
    or not private.allow('track:' || left(v_number, 20), 60) then
    return jsonb_build_object('error', 'TOO_MANY_TRIES');
  end if;
  select * into v_order from public.orders where number = v_number and phone = private.clean_phone(p_phone);
  if not found then return null; end if;
  return private.order_view(v_order);
end $$;

-- The customer enters the 12-digit UPI reference after paying. The owner still checks the money arrived.
create function public.submit_payment(p_number text, p_phone text, p_upi_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders; v_ref text := regexp_replace(coalesce(p_upi_ref, ''), '\s', '', 'g');
begin
  if not private.allow('pay-ip:' || private.client_ip(), 30) then
    return jsonb_build_object('error', 'TOO_MANY_TRIES');
  end if;
  if v_ref !~ '^[0-9]{12}$' then return jsonb_build_object('error', 'BAD_REFERENCE'); end if;

  update public.orders set upi_ref = v_ref, payment_status = 'submitted'
  where number = upper(trim(p_number)) and phone = private.clean_phone(p_phone)
    and status = 'pending_payment' and payment_status in ('unpaid', 'submitted')
  returning * into v_order;
  if not found then return jsonb_build_object('error', 'NOT_WAITING_FOR_PAYMENT'); end if;
  return private.order_view(v_order);
end $$;

-- Called every hour by the website. Frees stock held by unpaid orders and keeps the free project awake.
create function public.housekeeping() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_stock();
  perform private.cancel_expired();
  delete from private.rate_limits where window_start < now() - interval '1 day';
end $$;

create function public.is_admin() returns boolean
language sql stable set search_path = '' as $$ select private.is_admin() $$;

-- 'confirmed' means the owner has seen the money arrive.
create function public.admin_set_order_status(
  p_order_id uuid, p_status text, p_courier text default null, p_tracking_number text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  perform private.require_admin();
  perform private.lock_stock();
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  if not (case p_status
    when 'confirmed' then v_order.status = 'pending_payment'
    when 'packed' then v_order.status = 'confirmed'
    when 'shipped' then v_order.status = 'packed' and v_order.fulfilment = 'delivery'
    when 'delivered' then v_order.status = 'shipped' or (v_order.status = 'packed' and v_order.fulfilment = 'pickup')
    when 'cancelled' then v_order.status in ('pending_payment', 'confirmed', 'packed')
    else false
  end) then raise exception 'BAD_STATUS_CHANGE'; end if;

  if p_status = 'cancelled' then perform private.return_stock(p_order_id); end if;
  update public.orders set
    status = p_status,
    payment_status = case when p_status = 'confirmed' then 'received' else payment_status end,
    courier = coalesce(nullif(trim(p_courier), ''), courier),
    tracking_number = coalesce(nullif(trim(p_tracking_number), ''), tracking_number)
  where id = p_order_id;
end $$;

create function public.admin_mark_refunded(p_order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  update public.orders set payment_status = 'refunded'
  where id = p_order_id and status in ('cancelled', 'delivered') and payment_status in ('submitted', 'received');
  if not found then raise exception 'BAD_STATUS_CHANGE'; end if;
end $$;

-- Who can do what ------------------------------------------------------------

alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table private.rate_limits enable row level security;

revoke all on public.admins, public.categories, public.products, public.product_images, public.product_variants,
  public.delivery_zones, public.settings, public.orders, public.order_items from anon, authenticated;

grant select on public.categories, public.products, public.product_images, public.product_variants,
  public.delivery_zones, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images,
  public.product_variants, public.delivery_zones to authenticated;
grant update on public.settings to authenticated;
grant select on public.orders, public.order_items to authenticated;

create policy "everyone sees visible categories" on public.categories for select to anon, authenticated using (visible);
create policy "everyone sees visible products" on public.products for select to anon, authenticated using (visible);
create policy "everyone sees images of visible products" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.visible));
create policy "everyone sees variants of visible products" on public.product_variants for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.visible));
create policy "everyone sees delivery charges" on public.delivery_zones for select to anon, authenticated using (true);
create policy "everyone sees settings" on public.settings for select to anon, authenticated using (true);

create policy "admins manage categories" on public.categories for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins manage products" on public.products for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins manage images" on public.product_images for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins manage variants" on public.product_variants for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins manage delivery charges" on public.delivery_zones for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins change settings" on public.settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins see orders" on public.orders for select to authenticated using ((select private.is_admin()));
create policy "admins see order items" on public.order_items for select to authenticated using ((select private.is_admin()));

revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

revoke execute on function
  public.get_delivery_charge(text, text, int), public.place_order(uuid, jsonb, jsonb, text, int),
  public.track_order(text, text), public.submit_payment(text, text, text), public.housekeeping(),
  public.is_admin(), public.admin_set_order_status(uuid, text, text, text), public.admin_mark_refunded(uuid)
  from public, anon, authenticated;
grant execute on function
  public.get_delivery_charge(text, text, int), public.place_order(uuid, jsonb, jsonb, text, int),
  public.track_order(text, text), public.submit_payment(text, text, text), public.housekeeping()
  to anon, authenticated;
grant execute on function
  public.is_admin(), public.admin_set_order_status(uuid, text, text, text), public.admin_mark_refunded(uuid)
  to authenticated;

-- Product photos: anyone can view, only admins can change --------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 1048576, array['image/webp', 'image/jpeg']);

create policy "admins see product photos" on storage.objects for select to authenticated
  using (bucket_id = 'products' and (select private.is_admin()));
create policy "admins add product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (select private.is_admin()));
create policy "admins change product photos" on storage.objects for update to authenticated
  using (bucket_id = 'products' and (select private.is_admin()))
  with check (bucket_id = 'products' and (select private.is_admin()));
create policy "admins delete product photos" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (select private.is_admin()));

-- Starting data --------------------------------------------------------------

insert into public.settings default values;

insert into public.categories (sort, slug, group_title, name, tag, description) values
  (10, 'woollen-suits', 'Winter Collection', 'Woollen Suits', 'Stitched & Unstitched', 'Soft woollen suit sets in rich colours and prints.'),
  (20, 'stoles-shawls', 'Winter Collection', 'Stoles & Shawls', null, 'Elegant wraps to layer over any outfit.'),
  (30, 'woollen-leggings', 'Winter Collection', 'Woollen Leggings', null, 'Warm, comfortable leggings for daily winter wear.'),
  (40, 'blazers', 'Winter Collection', 'Blazers', null, 'Sharp, polished layers for a smart look.'),
  (50, 'cardigans', 'Winter Collection', 'Cardigans', null, 'Easy, cozy knits to pair with everything.'),
  (60, 'woollen-trousers', 'Winter Collection', 'Woollen Trousers', null, 'Warm trousers and Korean-style pants.'),
  (70, 'suits', 'Ethnic Wear', 'Suits', 'Stitched & Unstitched', 'Beautiful ladies’ suits for everyday and festive wear.'),
  (80, 'gowns', 'Ethnic Wear', 'Gowns', null, 'Graceful gowns for occasions and celebrations.'),
  (90, 'sharara-sets', 'Ethnic Wear', 'Sharara Sets', null, 'Flowing sharara sets with an elegant finish.'),
  (100, 'crop-tops', 'Western & Contemporary', 'Crop Tops', null, 'Trendy tops for a youthful, modern wardrobe.'),
  (110, 'palazzo-pants', 'Western & Contemporary', 'Palazzo Pants', null, 'Comfortable, flowy palazzos in many styles.'),
  (120, 'jeans', 'Western & Contemporary', 'Jeans', null, 'Everyday denim in flattering fits.');

commit;
