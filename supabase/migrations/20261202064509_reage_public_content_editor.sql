alter table public.reage_admin_content
  add column gallery_images text[] not null default '{}',
  add constraint reage_content_gallery_images_limit check (cardinality(gallery_images) <= 8);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reage-content-images', 'reage-content-images', false, 4194304, array['image/jpeg','image/png','image/webp']);

create policy reage_content_image_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'reage-content-images' and (select reage_private.is_admin()));
create policy reage_content_image_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'reage-content-images' and (select reage_private.is_admin()));
create policy reage_content_image_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'reage-content-images' and (select reage_private.is_admin()));
create policy reage_content_image_published_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'reage-content-images' and exists (
    select 1 from public.reage_admin_content c
    where c.id::text = split_part(objects.name, '/', 1)
      and c.kind in ('notices', 'magazine', 'gallery') and c.published
      and (
        c.image_url = '/api/content/images/' || objects.name
        or ('/api/content/images/' || objects.name) = any(c.gallery_images)
        or strpos(c.body, '](/api/content/images/' || objects.name || ')') > 0
      )
  ));
