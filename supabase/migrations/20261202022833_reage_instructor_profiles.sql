alter table public.reage_admin_content
  drop constraint reage_admin_content_kind_check,
  add constraint reage_admin_content_kind_check
    check (kind in ('notices','magazine','gallery','banners','popups','faqs','stores','instructors'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reage-instructor-images', 'reage-instructor-images', false, 4194304,
        array['image/jpeg','image/png','image/webp']);

create policy reage_instructor_image_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'reage-instructor-images' and (select reage_private.is_admin()));

create policy reage_instructor_image_published_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'reage-instructor-images' and exists (
    select 1 from public.reage_admin_content as content
    where content.kind = 'instructors' and content.published and content.image_url = objects.name
  ));

create policy reage_instructor_image_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'reage-instructor-images' and (select reage_private.is_admin()));

create policy reage_instructor_image_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'reage-instructor-images' and (select reage_private.is_admin()));
