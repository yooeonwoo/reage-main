alter table reage_private.admins add column login_id text unique
  check (login_id ~ '^[a-z][a-z0-9_]{3,19}$');

create function reage_private.check_login_id_assignment() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.login_id is null then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.login_id, 2429));
  if exists (select 1 from reage_private.admins a where a.login_id = new.login_id and a.user_id <> new.user_id)
      or exists (select 1 from public.reage_members m where m.login_id = new.login_id and m.user_id <> new.user_id) then
    raise exception 'Login ID is already assigned' using errcode = '23505';
  end if;
  return new;
end;
$$;
revoke execute on function reage_private.check_login_id_assignment() from public, anon, authenticated;

create trigger reage_check_member_login_id before insert or update of login_id on public.reage_members
  for each row execute function reage_private.check_login_id_assignment();
create trigger reage_check_admin_login_id before insert or update of login_id on reage_private.admins
  for each row execute function reage_private.check_login_id_assignment();

create or replace function reage_private.login_id_available(value text) returns boolean
language sql stable security definer set search_path='' as $$
  select value ~ '^[a-z][a-z0-9_]{3,19}$'
    and not exists(select 1 from public.reage_members where login_id = value)
    and not exists(select 1 from reage_private.admins where login_id = value);
$$;

create or replace function reage_private.login_email(value text) returns text
language sql stable security definer set search_path='' as $$
  select u.email from auth.users u join (
    select user_id from public.reage_members where login_id = value
    union
    select user_id from reage_private.admins where login_id = value
  ) as account on account.user_id = u.id;
$$;
