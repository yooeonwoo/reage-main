alter table public.reage_orders
  add column checkout_key uuid,
  add column payment_provider text check (payment_provider is null or payment_provider = 'toss_card'),
  add column payment_mode text check (payment_mode in ('test','live')),
  add column payment_status text check (payment_status in ('pending','confirming','paid','partially_refunded','refunded','failed')),
  add column subtotal integer check (subtotal >= 0),
  add column discount integer not null default 0 check (discount >= 0),
  add column shipping_fee integer not null default 0 check (shipping_fee >= 0),
  add column refunded_amount integer not null default 0 check (refunded_amount between 0 and total),
  add column coupon_code text,
  add column checkout_snapshot jsonb,
  add column paid_at timestamptz;
create unique index reage_order_checkout_request on public.reage_orders(user_id,checkout_key) where checkout_key is not null;

create table reage_private.checkout_settings (
  singleton boolean primary key default true check (singleton),
  shipping_fee integer not null default 0 check (shipping_fee between 0 and 1000000)
);
insert into reage_private.checkout_settings default values;
create table reage_private.payments (
  order_id uuid primary key references public.reage_orders(id) on delete restrict,
  payment_key text not null unique check (length(payment_key) between 1 and 200),
  request_key uuid not null unique default gen_random_uuid(),
  state text not null default 'confirming' check (state in ('confirming','paid','failed')),
  created_at timestamptz not null default now()
);
create table reage_private.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references reage_private.payments(order_id) on delete restrict,
  request_id uuid not null,
  amount integer not null check (amount > 0),
  reason text not null check (length(reason) between 1 and 200),
  requested_by uuid references auth.users(id) on delete set null,
  state text not null default 'pending' check (state in ('pending','completed','rejected')),
  transaction_key text unique,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(order_id,request_id)
);
create unique index reage_open_refund_per_order on reage_private.refunds(order_id) where state = 'pending';
alter table reage_private.checkout_settings enable row level security;
alter table reage_private.payments enable row level security;
alter table reage_private.refunds enable row level security;
revoke all on reage_private.checkout_settings, reage_private.payments, reage_private.refunds from public, anon, authenticated;

create function reage_private.create_checkout(request_id uuid, items jsonb, receiver text, telephone text, address text, coupon text, mode text)
returns text language plpgsql security definer set search_path='' as $$
declare
  buyer uuid := auth.uid();
  previous public.reage_orders;
  created public.reage_orders;
  product public.reage_products;
  offer public.reage_offers;
  entry record;
  rule public.reage_coupons;
  basket jsonb := '[]'::jsonb;
  snapshot jsonb;
  merchandise bigint := 0;
  savings integer := 0;
  freight integer;
  price integer;
begin
  if buyer is null or not reage_private.can_access_professional() then raise exception 'Approved member required' using errcode='42501'; end if;
  if request_id is null or jsonb_typeof(items) is distinct from 'array' or mode is null or mode not in ('test','live')
     or length(coalesce(btrim(receiver),'')) not between 1 and 80 or coalesce(telephone,'') !~ '^[0-9]{9,11}$'
     or length(coalesce(btrim(address),'')) not between 8 and 360 then raise exception 'Invalid checkout' using errcode='22023'; end if;
  if jsonb_array_length(items) not between 1 and 60
     or (select count(distinct x.slug) from jsonb_to_recordset(items) x(slug text)) <> jsonb_array_length(items)
  then raise exception 'Invalid cart' using errcode='22023'; end if;
  coupon := nullif(upper(btrim(coupon)),'');
  snapshot := jsonb_build_array(items,receiver,telephone,address,coupon,mode);
  perform pg_advisory_xact_lock(hashtextextended(buyer::text, 712032));
  select * into previous from public.reage_orders o where o.user_id=buyer and o.checkout_key=request_id;
  if found then
    if previous.checkout_snapshot is distinct from snapshot then raise exception 'Checkout already exists' using errcode='22023'; end if;
    return previous.order_number;
  end if;
  if (select count(*) from public.reage_orders o where o.user_id=buyer and o.payment_provider='toss_card' and o.created_at > now()-interval '10 minutes') >= 20
    then raise exception 'Too many checkout attempts' using errcode='22023'; end if;

  for entry in select x.* from jsonb_to_recordset(items) x(slug text,quantity integer) order by x.slug loop
    select * into product from public.reage_products p where p.slug=entry.slug and p.status='active';
    if not found then raise exception 'Product unavailable' using errcode='22023'; end if;
    select * into offer from public.reage_offers o where o.slug=entry.slug and o.channel='professional' and o.visible;
    if not found or entry.quantity is null or entry.quantity not between offer.min_quantity and least(offer.max_quantity,product.stock)
    then raise exception 'Invalid stock or quantity' using errcode='22023'; end if;
    price := coalesce(offer.sale_price,offer.price);
    merchandise := merchandise + price::bigint * entry.quantity;
    basket := basket || jsonb_build_array(jsonb_build_object('slug',product.slug,'name',product.name,'quantity',entry.quantity,'price',price));
  end loop;
  if merchandise not between 100 and 2000000000 then raise exception 'Invalid subtotal' using errcode='22023'; end if;
  if coupon is not null then
    select * into rule from public.reage_coupons c where c.code=coupon and c.active
      and (c.starts_at is null or c.starts_at<=now()) and (c.ends_at is null or c.ends_at>now()) and c.minimum_total<=merchandise;
    if not found then raise exception 'Coupon unavailable' using errcode='22023'; end if;
    savings := case when rule.discount_type='percent' then (merchandise*rule.discount_value/100)::integer
                    else least(rule.discount_value,merchandise::integer) end;
  end if;
  select s.shipping_fee into strict freight from reage_private.checkout_settings s where s.singleton;
  if merchandise-savings+freight < 100 then raise exception 'Card amount below minimum' using errcode='22023'; end if;
  insert into public.reage_orders(order_number,user_id,recipient,phone,delivery_address,total,checkout_key,
    payment_provider,payment_mode,payment_status,subtotal,discount,shipping_fee,coupon_code,checkout_snapshot)
  values('REAGE-'||replace(gen_random_uuid()::text,'-',''),buyer,btrim(receiver),telephone,btrim(address),merchandise-savings+freight,
    request_id,'toss_card',mode,'pending',merchandise,savings,freight,coupon,snapshot) returning * into created;
  insert into public.reage_order_items(order_id,product_slug,product_name,quantity,unit_price)
  select created.id,x.slug,x.name,x.quantity,x.price from jsonb_to_recordset(basket) x(slug text,name text,quantity integer,price integer);
  return created.order_number;
end;
$$;

create function public.reage_create_checkout(request_id uuid, items jsonb, receiver text, telephone text, address text, coupon text, mode text)
returns text language sql set search_path='' as $$
  select reage_private.create_checkout(request_id,items,receiver,telephone,address,coupon,mode);
$$;
revoke execute on function reage_private.create_checkout(uuid,jsonb,text,text,text,text,text),
  public.reage_create_checkout(uuid,jsonb,text,text,text,text,text) from public, anon, authenticated;
grant execute on function reage_private.create_checkout(uuid,jsonb,text,text,text,text,text),
  public.reage_create_checkout(uuid,jsonb,text,text,text,text,text) to authenticated;

create function reage_private.adjust_checkout_stock(order_id uuid, direction integer) returns void
language plpgsql set search_path='' as $$
declare item record;
begin
  for item in select oi.product_slug as slug,oi.quantity
    from public.reage_order_items oi where oi.order_id=adjust_checkout_stock.order_id order by oi.product_slug loop
    update public.reage_products p set stock=p.stock + direction*item.quantity,updated_at=now()
      where p.slug=item.slug and (direction=1 or (p.stock>=item.quantity and p.status='active'
        and exists(select 1 from public.reage_offers f where f.slug=p.slug and f.channel='professional' and f.visible
          and item.quantity between f.min_quantity and f.max_quantity)));
    if not found and direction=-1 then raise exception 'Insufficient stock' using errcode='22023'; end if;
  end loop;
end;
$$;
revoke execute on function reage_private.adjust_checkout_stock(uuid,integer) from public, anon, authenticated;

create function public.reage_prepare_payment(number text, buyer uuid, secret_ref text, amount integer, mode text)
returns jsonb language plpgsql set search_path='' as $$
declare
  sale public.reage_orders;
  payment reage_private.payments;
begin
  select * into sale from public.reage_orders o where o.order_number=number and o.user_id=buyer for update;
  if not found or sale.payment_provider is distinct from 'toss_card' or sale.payment_mode is distinct from mode
     or sale.total is distinct from amount or coalesce(length(secret_ref),0) not between 1 and 200
  then raise exception 'Payment does not match order' using errcode='22023'; end if;
  select * into payment from reage_private.payments p where p.order_id=sale.id;
  if found then
    if payment.payment_key is distinct from secret_ref then raise exception 'Payment key mismatch' using errcode='22023'; end if;
  else
    if sale.payment_status is distinct from 'pending' or sale.status <> 'awaiting_payment' or sale.created_at < now()-interval '30 minutes'
    then raise exception 'Order is no longer payable' using errcode='22023'; end if;
    perform reage_private.adjust_checkout_stock(sale.id,-1);
    insert into reage_private.payments(order_id,payment_key) values(sale.id,secret_ref) returning * into payment;
    update public.reage_orders set payment_status='confirming' where id=sale.id;
  end if;
  return jsonb_build_object('id',sale.id,'requestKey',payment.request_key,'state',payment.state);
end;
$$;

create function public.reage_finish_payment(sale_id uuid, secret_ref text, outcome text)
returns boolean language plpgsql set search_path='' as $$
declare
  payment reage_private.payments;
  result_status text;
begin
  if outcome is null or outcome not in ('paid','failed') then raise exception 'Invalid outcome' using errcode='22023'; end if;
  perform 1 from public.reage_orders where id=sale_id for update;
  select * into payment from reage_private.payments p where p.order_id=sale_id and p.payment_key=secret_ref for update;
  if not found then return false; end if;
  if payment.state<>'confirming' then return payment.state=outcome; end if;
  result_status := case when outcome='paid' then 'paid' else 'cancelled' end;
  if outcome='failed' then perform reage_private.adjust_checkout_stock(sale_id,1); end if;
  update reage_private.payments set state=outcome where order_id=sale_id;
  update public.reage_orders set status=result_status,payment_status=outcome,paid_at=case when outcome='paid' then now() else null end where id=sale_id;
  insert into public.reage_order_status_history(order_id,old_status,new_status) values(sale_id,'awaiting_payment',result_status);
  return true;
end;
$$;

create function public.reage_prepare_refund(sale_id uuid, actor uuid, request uuid, refund_amount integer, refund_reason text, mode text)
returns jsonb language plpgsql set search_path='' as $$
declare
  sale public.reage_orders;
  payment reage_private.payments;
  refund reage_private.refunds;
begin
  if not exists(select 1 from reage_private.admins where user_id=actor) then raise exception 'Administrator required' using errcode='42501'; end if;
  select * into sale from public.reage_orders where id=sale_id for update;
  if not found or sale.payment_mode is distinct from mode then raise exception 'Payment mode mismatch' using errcode='22023'; end if;
  select * into payment from reage_private.payments p where p.order_id=sale_id and p.state='paid';
  if not found then raise exception 'Payment is not captured' using errcode='22023'; end if;
  select * into refund from reage_private.refunds r where r.order_id=sale_id and r.request_id=request;
  if not found then
    if request is null or refund_amount is null or refund_amount not between 1 and sale.total-sale.refunded_amount
       or length(coalesce(btrim(refund_reason),'')) not between 1 and 200
    then raise exception 'Invalid refund amount or reason' using errcode='22023'; end if;
    insert into reage_private.refunds(order_id,request_id,amount,reason,requested_by)
      values(sale_id,request,refund_amount,btrim(refund_reason),actor) returning * into refund;
  end if;
  return jsonb_build_object('id',refund.id,'paymentKey',payment.payment_key,'orderNumber',sale.order_number,
    'amount',refund.amount,'reason',refund.reason,'state',refund.state,'total',sale.total,
    'balance',sale.total-sale.refunded_amount,'createdAt',refund.created_at);
end;
$$;

create function public.reage_finish_refund(sale_id uuid, refund_id uuid, transaction_ref text, verified_balance integer)
returns boolean language plpgsql set search_path='' as $$
declare
  sale public.reage_orders;
  refund reage_private.refunds;
  cancel_order boolean;
begin
  select * into sale from public.reage_orders where id=sale_id for update;
  if not found then return false; end if;
  select * into refund from reage_private.refunds r where r.id=refund_id and r.order_id=sale_id for update;
  if not found or coalesce(length(transaction_ref),0) not between 1 and 64 then return false; end if;
  if refund.state='completed' then return refund.transaction_key=transaction_ref; end if;
  if refund.state<>'pending' then return false; end if;
  if verified_balance is null or verified_balance<0 or verified_balance<>sale.total-sale.refunded_amount-refund.amount then return false; end if;
  cancel_order := verified_balance=0 and sale.status in ('paid','preparing');
  if cancel_order then
    perform reage_private.adjust_checkout_stock(sale_id,1);
    insert into public.reage_order_status_history(order_id,old_status,new_status,changed_by) values(sale_id,sale.status,'cancelled',refund.requested_by);
  end if;
  update reage_private.refunds set state='completed',transaction_key=transaction_ref,completed_at=now() where id=refund_id;
  update public.reage_orders set refunded_amount=total-verified_balance,
    payment_status=case when verified_balance=0 then 'refunded' else 'partially_refunded' end,
    status=case when cancel_order then 'cancelled' else status end where id=sale_id;
  return true;
end;
$$;

create function public.reage_reject_refund(sale_id uuid, refund_id uuid, verified_balance integer)
returns boolean language plpgsql set search_path='' as $$
begin
  perform 1 from public.reage_orders where id=sale_id and total-refunded_amount=verified_balance for update;
  if not found then return false; end if;
  update reage_private.refunds set state='rejected',completed_at=now()
    where id=refund_id and order_id=sale_id and state='pending';
  return found;
end;
$$;

create function public.reage_admin_refunds(sale_id uuid) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('request_id', r.request_id, 'amount',r.amount,'reason',r.reason,'state',r.state,'created_at',r.created_at) order by r.created_at desc),'[]'::jsonb)
  from reage_private.refunds r where r.order_id=sale_id;
$$;
create function public.reage_payment_context(number text, buyer uuid, mode text)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('secretRef',p.payment_key,'amount',o.total)
    from public.reage_orders o join reage_private.payments p on p.order_id=o.id
    where o.order_number=number and o.user_id=buyer and o.payment_mode=mode and p.state='confirming';
$$;
-- The provider keys stay private. Only the server credential can run payment
-- mutations or list refund operations; the application authenticates the actor.
revoke execute on function public.reage_prepare_payment(text,uuid,text,integer,text), public.reage_finish_payment(uuid,text,text),
  public.reage_prepare_refund(uuid,uuid,uuid,integer,text,text), public.reage_finish_refund(uuid,uuid,text,integer),
  public.reage_admin_refunds(uuid), public.reage_payment_context(text,uuid,text), public.reage_reject_refund(uuid,uuid,integer) from public, anon, authenticated;
grant usage on schema reage_private to service_role;
grant select, insert, update on reage_private.payments, reage_private.refunds to service_role;
grant select on reage_private.admins, public.reage_order_items, public.reage_offers to service_role;
grant select, update on public.reage_orders, public.reage_products to service_role;
grant insert on public.reage_order_status_history to service_role;
grant execute on function reage_private.adjust_checkout_stock(uuid,integer),
  public.reage_prepare_payment(text,uuid,text,integer,text), public.reage_finish_payment(uuid,text,text),
  public.reage_prepare_refund(uuid,uuid,uuid,integer,text,text), public.reage_finish_refund(uuid,uuid,text,integer),
  public.reage_admin_refunds(uuid), public.reage_payment_context(text,uuid,text), public.reage_reject_refund(uuid,uuid,integer) to service_role;

-- Existing offline orders retain their previous status transitions. Toss orders
-- only move from payment wait via the verified provider result.
create function reage_private.guard_toss_order_status() returns trigger language plpgsql set search_path='' as $$
begin
  if old.payment_provider='toss_card' and old.status='awaiting_payment' and new.status<>old.status
     and old.payment_status is not distinct from new.payment_status
  then raise exception 'Confirm or reconcile the Toss payment first' using errcode='22023'; end if;
  if old.payment_provider='toss_card' and new.status='shipped'
     and exists(select 1 from reage_private.refunds r where r.order_id=old.id and r.state='pending')
  then raise exception 'Refund is pending' using errcode='22023'; end if;
  return new;
end;
$$;
revoke execute on function reage_private.guard_toss_order_status() from public, anon, authenticated;
create trigger reage_toss_status_guard before update of status on public.reage_orders
  for each row execute function reage_private.guard_toss_order_status();
