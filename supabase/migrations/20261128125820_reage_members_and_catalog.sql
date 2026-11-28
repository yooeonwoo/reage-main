create schema reage_private;
revoke all on schema reage_private from public;
grant usage on schema reage_private to anon, authenticated, service_role;

create table public.reage_members (
  user_id uuid primary key references auth.users(id) on delete cascade deferrable initially deferred,
  login_id text not null unique check (login_id ~ '^[a-z][a-z0-9_]{3,19}$'),
  full_name text not null check (length(full_name) between 1 and 80),
  phone text not null check (phone ~ '^[0-9]{9,11}$'),
  postal_code text not null check (postal_code ~ '^[0-9]{5}$'),
  address text not null check (length(address) between 1 and 200),
  address_detail text not null check (length(address_detail) <= 120),
  member_type text not null check (member_type in ('general','business')),
  terms_version text not null,
  agreed_at timestamptz not null default now(),
  marketing_email boolean not null default false,
  marketing_sms boolean not null default false
);
create table reage_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table reage_private.admins enable row level security;

create table public.reage_business_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null check (length(business_name) between 1 and 120),
  business_number text not null check (business_number ~ '^[0-9]{10}$'),
  region text not null check (length(region) between 1 and 30),
  document_path text not null unique,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  review_note text check (length(review_note) <= 500),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);
create unique index reage_one_active_application on public.reage_business_applications(user_id)
  where status in ('pending','approved');
create index reage_application_history_idx on public.reage_business_applications(user_id, created_at desc);
create index reage_application_review_idx on public.reage_business_applications(status, created_at desc);

create function reage_private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from reage_private.admins where user_id = (select auth.uid()));
$$;
create function reage_private.can_access_professional() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.reage_business_applications where user_id = (select auth.uid()) and status = 'approved');
$$;
create function public.is_reage_admin() returns boolean language sql stable set search_path='' as $$
  select reage_private.is_admin();
$$;
create function public.can_access_reage_professional() returns boolean language sql stable set search_path='' as $$
  select reage_private.can_access_professional();
$$;

create function reage_private.register_member() returns trigger language plpgsql security definer set search_path='' as $$
declare
  registration jsonb := new.raw_user_meta_data->'reage_signup';
begin
  if registration is null then return new; end if;
  if registration->>'terms' is distinct from '2026-11-28' then
    raise exception 'Invalid registration terms version';
  end if;
  insert into public.reage_members (
    user_id, login_id, full_name, phone, postal_code, address, address_detail, member_type,
    terms_version, marketing_email, marketing_sms
  ) values (
    new.id, registration->>'login_id', registration->>'full_name', registration->>'phone',
    registration->>'postal_code', registration->>'address', registration->>'address_detail',
    registration->>'member_type', registration->>'terms',
    coalesce(registration->>'marketing_email' = 'true', false),
    coalesce(registration->>'marketing_sms' = 'true', false)
  );
  new.raw_user_meta_data := new.raw_user_meta_data - 'reage_signup';
  return new;
end;
$$;
create trigger reage_create_member before insert on auth.users
  for each row execute function reage_private.register_member();

create function reage_private.login_id_available(value text) returns boolean language sql stable security definer set search_path='' as $$
  select value ~ '^[a-z][a-z0-9_]{3,19}$' and not exists(select 1 from public.reage_members where login_id = value);
$$;
create function public.reage_login_id_available(value text) returns boolean language sql stable set search_path='' as $$
  select reage_private.login_id_available(value);
$$;
create function reage_private.login_email(value text) returns text language sql stable security definer set search_path='' as $$
  select u.email from auth.users u join public.reage_members m on m.user_id = u.id
  where m.login_id = value;
$$;
create function public.reage_login_email(value text) returns text language sql stable set search_path='' as $$
  select reage_private.login_email(value);
$$;

alter table public.reage_members enable row level security;
alter table public.reage_business_applications enable row level security;
revoke all on public.reage_members, public.reage_business_applications from anon, authenticated;
grant select on public.reage_members, public.reage_business_applications to authenticated;
create policy reage_member_read on public.reage_members for select to authenticated
  using (user_id = (select auth.uid()) or (select reage_private.is_admin()));
create policy reage_application_read on public.reage_business_applications for select to authenticated
  using (user_id = (select auth.uid()) or (select reage_private.is_admin()));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('reage-business-documents', 'reage-business-documents', false, 4194304, array['application/pdf','image/jpeg','image/png']),
       ('reage-product-images', 'reage-product-images', true, 4194304, array['image/jpeg','image/png','image/webp']);

create policy reage_document_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'reage-business-documents' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy reage_document_read on storage.objects for select to authenticated using (
  bucket_id = 'reage-business-documents' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or ((select reage_private.is_admin()) and exists (
      select 1 from public.reage_business_applications a where a.document_path = storage.objects.name
    ))
  )
);
create policy reage_unsubmitted_document_delete on storage.objects for delete to authenticated using (
  bucket_id = 'reage-business-documents' and (storage.foldername(name))[1] = (select auth.uid())::text
  and not exists (select 1 from public.reage_business_applications a where a.document_path = storage.objects.name)
);
create policy reage_product_image_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'reage-product-images' and (select reage_private.is_admin()));
create policy reage_product_image_manage on storage.objects for select to authenticated
  using (bucket_id = 'reage-product-images' and (select reage_private.is_admin()));
create policy reage_product_image_delete on storage.objects for delete to authenticated
  using (bucket_id = 'reage-product-images' and (select reage_private.is_admin()));

create function reage_private.submit_application(shop text, number text, area text, document text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  applicant uuid := auth.uid();
  application uuid;
begin
  if applicant is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'reage-business-documents'
    and name = document and (storage.foldername(name))[1] = applicant::text) then
    raise exception 'Missing uploaded document';
  end if;
  insert into public.reage_business_applications(user_id,business_name,business_number,region,document_path)
  values (applicant, shop, number, area, document) returning id into application;
  return application;
end;
$$;
create function public.reage_submit_application(shop text, number text, area text, document text)
returns uuid language sql set search_path='' as $$
  select reage_private.submit_application(shop, number, area, document);
$$;

create function reage_private.review_application(application uuid, decision text, note text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if not reage_private.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
  if decision is null or decision not in ('approved','rejected') or (decision='rejected' and coalesce(trim(note),'')='') then
    raise exception 'Invalid decision';
  end if;
  update public.reage_business_applications set status = decision, review_note = nullif(trim(note),''),
    reviewed_at = now(), reviewed_by = auth.uid()
  where id = application and status = 'pending';
  return found;
end;
$$;
create function public.reage_review_application(application uuid, decision text, note text)
returns boolean language sql set search_path='' as $$
  select reage_private.review_application(application, decision, note);
$$;

create table public.reage_products (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 90),
  product_code text not null unique check (length(product_code) between 1 and 60),
  name text not null check (length(name) between 1 and 160),
  category text not null check (length(category) between 1 and 80),
  summary text not null default '' check (length(summary) <= 500),
  description text not null default '' check (length(description) <= 20000),
  images text[] not null default '{}' check (cardinality(images) <= 8),
  stock integer not null default 0 check (stock >= 0),
  status text not null default 'draft' check (status in ('draft','active','archived')),
  updated_at timestamptz not null default now()
);
create table public.reage_offers (
  slug text not null references public.reage_products(slug) on delete cascade,
  channel text not null check (channel in ('general','professional')),
  price integer not null check (price >= 0),
  sale_price integer check (sale_price >= 0 and sale_price <= price),
  visible boolean not null default false,
  min_quantity integer not null default 1 check (min_quantity >= 1),
  max_quantity integer not null default 99 check (max_quantity between min_quantity and 999),
  primary key (slug, channel)
);
create index reage_offers_visible_by_channel on public.reage_offers(channel, slug) where visible;
alter table public.reage_products enable row level security;
alter table public.reage_offers enable row level security;
revoke all on public.reage_products, public.reage_offers from anon, authenticated;
grant select on public.reage_products, public.reage_offers to anon, authenticated;
grant insert, update on public.reage_products, public.reage_offers to authenticated;

create function reage_private.product_is_active(value text) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.reage_products where slug = value and status = 'active');
$$;
create policy reage_offer_read on public.reage_offers for select to anon, authenticated using (
  (select reage_private.is_admin()) or (visible and reage_private.product_is_active(slug) and (
    channel = 'general' or (channel = 'professional' and (select reage_private.can_access_professional()))
  ))
);
create policy reage_product_read on public.reage_products for select to anon, authenticated using (
  (select reage_private.is_admin()) or (status = 'active' and exists (
    select 1 from public.reage_offers where reage_offers.slug = reage_products.slug and visible
  ))
);
create policy reage_offer_insert on public.reage_offers for insert to authenticated
  with check ((select reage_private.is_admin()));
create policy reage_offer_update on public.reage_offers for update to authenticated
  using ((select reage_private.is_admin())) with check ((select reage_private.is_admin()));
create policy reage_product_insert on public.reage_products for insert to authenticated
  with check ((select reage_private.is_admin()));
create policy reage_product_update on public.reage_products for update to authenticated
  using ((select reage_private.is_admin())) with check ((select reage_private.is_admin()));

create function public.reage_save_product(product jsonb, offers jsonb, creating boolean)
returns void language plpgsql set search_path='' as $$
declare
  item public.reage_products := jsonb_populate_record(null::public.reage_products, product);
begin
  if not reage_private.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
  if creating then
    insert into public.reage_products(slug,product_code,name,category,summary,description,images,stock,status)
    values (item.slug,item.product_code,item.name,item.category,item.summary,item.description,item.images,item.stock,item.status);
  else
    update public.reage_products set product_code=item.product_code, name=item.name, category=item.category,
      summary=item.summary, description=item.description, images=item.images, stock=item.stock, status=item.status, updated_at=now()
    where slug=item.slug;
    if not found then raise exception 'Product was removed'; end if;
  end if;
  insert into public.reage_offers(slug,channel,price,sale_price,visible,min_quantity,max_quantity)
  select item.slug, o.channel, o.price, o.sale_price, o.visible, o.min_quantity, o.max_quantity
  from jsonb_to_recordset(offers) as o(channel text,price integer,sale_price integer,visible boolean,min_quantity integer,max_quantity integer)
  on conflict (slug, channel) do update set price=excluded.price, sale_price=excluded.sale_price, visible=excluded.visible,
    min_quantity=excluded.min_quantity, max_quantity=excluded.max_quantity;
end;
$$;

revoke execute on all functions in schema reage_private from public, anon, authenticated;
grant execute on function reage_private.is_admin(), reage_private.can_access_professional(), reage_private.login_id_available(text), reage_private.product_is_active(text) to anon, authenticated;
grant execute on function reage_private.login_email(text) to service_role;
grant execute on function reage_private.submit_application(text,text,text,text), reage_private.review_application(uuid,text,text) to authenticated;
revoke execute on function public.is_reage_admin(), public.can_access_reage_professional(),
  public.reage_login_id_available(text), public.reage_login_email(text), public.reage_submit_application(text,text,text,text),
  public.reage_review_application(uuid,text,text), public.reage_save_product(jsonb,jsonb,boolean) from public, anon, authenticated;
grant execute on function public.reage_login_id_available(text) to anon, authenticated;
grant execute on function public.reage_login_email(text) to service_role;
grant execute on function public.is_reage_admin(), public.can_access_reage_professional(), public.reage_submit_application(text,text,text,text),
  public.reage_review_application(uuid,text,text), public.reage_save_product(jsonb,jsonb,boolean) to authenticated;
