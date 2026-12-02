create function reage_private.customer_activity_counts()
returns table (visited bigint, withdrawn bigint)
language sql stable security definer set search_path = ''
as $$
  select
    count(*) filter (where u.last_sign_in_at is not null and u.deleted_at is null),
    count(*) filter (where u.deleted_at is not null)
  from public.reage_members m
  join auth.users u on u.id = m.user_id
  where (select reage_private.is_admin())
  having (select reage_private.is_admin());
$$;

create function public.reage_customer_activity_counts()
returns table (visited bigint, withdrawn bigint)
language sql stable security invoker set search_path = ''
as $$
  select * from reage_private.customer_activity_counts();
$$;

revoke execute on function reage_private.customer_activity_counts() from public, anon, authenticated;
revoke execute on function public.reage_customer_activity_counts() from public, anon, authenticated;
grant execute on function reage_private.customer_activity_counts() to authenticated;
grant execute on function public.reage_customer_activity_counts() to authenticated;
