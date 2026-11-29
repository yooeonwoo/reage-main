create table public.reage_admin_content (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('notices','magazine','gallery','banners','popups','faqs','stores')),
  title text not null check (length(title) between 1 and 160),
  summary text not null default '' check (length(summary) <= 500),
  body text not null default '' check (length(body) <= 20000),
  image_url text check (length(image_url) <= 1500),
  link_url text check (length(link_url) <= 1500),
  display_order integer not null default 0 check (display_order >= 0),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index reage_content_by_kind on public.reage_admin_content(kind, display_order, created_at desc, id);
alter table public.reage_admin_content enable row level security;
revoke all on public.reage_admin_content from anon, authenticated;
grant select on public.reage_admin_content to anon, authenticated;
grant insert, update on public.reage_admin_content to authenticated;
create policy reage_content_read on public.reage_admin_content for select to anon, authenticated
  using (published or (select reage_private.is_admin()));
create policy reage_content_insert on public.reage_admin_content for insert to authenticated
  with check ((select reage_private.is_admin()));
create policy reage_content_update on public.reage_admin_content for update to authenticated
  using ((select reage_private.is_admin())) with check ((select reage_private.is_admin()));

create table public.reage_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{3,40}$'),
  title text not null check (length(title) between 1 and 120),
  discount_type text not null check (discount_type in ('fixed','percent')),
  discount_value integer not null check (discount_value > 0 and (discount_type <> 'percent' or discount_value <= 100)),
  minimum_total integer not null default 0 check (minimum_total >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  check (starts_at is null or ends_at is null or ends_at > starts_at)
);
alter table public.reage_coupons enable row level security;
revoke all on public.reage_coupons from anon, authenticated;
grant select, insert, update on public.reage_coupons to authenticated;
create policy reage_coupon_read on public.reage_coupons for select to authenticated using ((select reage_private.is_admin()));
create policy reage_coupon_insert on public.reage_coupons for insert to authenticated with check ((select reage_private.is_admin()));
create policy reage_coupon_update on public.reage_coupons for update to authenticated
  using ((select reage_private.is_admin())) with check ((select reage_private.is_admin()));

create table public.reage_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment','paid','preparing','shipped','delivered','cancelled')),
  recipient text not null,
  phone text not null,
  delivery_address text not null,
  total integer not null check (total >= 0),
  carrier text,
  tracking_number text,
  created_at timestamptz not null default now(),
  shipped_at timestamptz
);
create index reage_orders_member on public.reage_orders(user_id, created_at desc);
create index reage_orders_status on public.reage_orders(status, created_at desc);
create index reage_orders_shipping on public.reage_orders(shipped_at desc) where shipped_at is not null;
create table public.reage_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.reage_orders(id) on delete cascade,
  product_slug text references public.reage_products(slug) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0)
);
create index reage_order_items_order on public.reage_order_items(order_id);
create table public.reage_order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.reage_orders(id) on delete cascade,
  old_status text not null,
  new_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index reage_order_history_order on public.reage_order_status_history(order_id, created_at desc);

alter table public.reage_orders enable row level security;
alter table public.reage_order_items enable row level security;
alter table public.reage_order_status_history enable row level security;
revoke all on public.reage_orders, public.reage_order_items, public.reage_order_status_history from anon, authenticated;
grant select on public.reage_orders, public.reage_order_items, public.reage_order_status_history to authenticated;
create policy reage_order_read on public.reage_orders for select to authenticated
  using (user_id = (select auth.uid()) or (select reage_private.is_admin()));
create policy reage_order_item_read on public.reage_order_items for select to authenticated
  using (exists(select 1 from public.reage_orders o where o.id = order_id));
create policy reage_order_history_read on public.reage_order_status_history for select to authenticated
  using ((select reage_private.is_admin()));

create function reage_private.transition_order(order_id uuid, expected text, next_status text, carrier text, tracking text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  now_shipped boolean := next_status = 'shipped';
begin
  if not reage_private.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
  if not coalesce(
    (expected='awaiting_payment' and next_status in ('paid','cancelled')) or
    (expected='paid' and next_status='preparing') or
    (expected='preparing' and next_status='shipped') or
    (expected='shipped' and next_status='delivered'), false
  ) then raise exception 'Invalid order status transition' using errcode='22023'; end if;
  if now_shipped and (nullif(btrim(carrier),'') is null or nullif(btrim(tracking),'') is null or length(carrier)>40 or length(tracking)>60)
    then raise exception 'Shipping requires a carrier and tracking number' using errcode='22023'; end if;
  update public.reage_orders o set status = next_status,
    carrier = case when now_shipped then btrim(transition_order.carrier) else o.carrier end,
    tracking_number = case when now_shipped then btrim(tracking) else o.tracking_number end,
    shipped_at = case when now_shipped then now() else o.shipped_at end
  where o.id = order_id and o.status = expected;
  if not found then return false; end if;
  insert into public.reage_order_status_history(order_id,old_status,new_status,changed_by)
    values (order_id,expected,next_status,auth.uid());
  return true;
end;
$$;
create function public.reage_transition_order(order_id uuid, expected text, next_status text, carrier text, tracking text)
returns boolean language sql set search_path='' as $$
  select reage_private.transition_order(order_id, expected, next_status, carrier, tracking);
$$;
revoke execute on function reage_private.transition_order(uuid,text,text,text,text),
  public.reage_transition_order(uuid,text,text,text,text) from public, anon, authenticated;
grant execute on function reage_private.transition_order(uuid,text,text,text,text),
  public.reage_transition_order(uuid,text,text,text,text) to authenticated;
