alter policy reage_content_image_published_read on storage.objects
  using (bucket_id = 'reage-content-images' and exists (
    select 1 from public.reage_admin_content c
    where c.id::text = split_part(objects.name, '/', 1)
      and c.kind in ('notices', 'magazine', 'gallery') and c.published
      and (
        c.image_url = '/api/content/images/' || objects.name
        or ('/api/content/images/' || objects.name) = any(c.gallery_images)
        or strpos(c.body, '](/api/content/images/' || objects.name || ')') > 0
        or (
          starts_with(c.body, 'reage-rich-html-v1' || chr(10))
          and strpos(c.body, ' src="/api/content/images/' || objects.name || '"') > 0
        )
      )
  ));
