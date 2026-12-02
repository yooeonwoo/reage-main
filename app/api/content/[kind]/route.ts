import { contentIdPattern, contentUrl, isEditorialKind } from '@/lib/public-content';
import { renderContentBody } from '@/lib/render-content-body';
import { supabase } from '@/lib/supabase';

const headers = { 'Cache-Control': 'no-store' };

export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const id = new URL(request.url).searchParams.get('id');
  if (!isEditorialKind(kind) || (id !== null && !contentIdPattern.test(id))) {
    return Response.json({ error: 'Not found' }, { status: 404, headers });
  }
  const db = await supabase();
  if (!db) return Response.json({ error: 'Unavailable' }, { status: 503, headers });
  const records = db.from('reage_admin_content')
    .select('id,title,summary,body,image_url,link_url,gallery_images,created_at')
    .eq('kind', kind).eq('published', true);
  const { data, error } = id ? await records.eq('id', id).limit(1)
    : await records.order('display_order').order('created_at', { ascending: false }).order('id').limit(200);
  if (error) return Response.json({ error: 'Unavailable' }, { status: 503, headers });
  if (id && !data.length) return Response.json({ error: 'Not found' }, { status: 404, headers });

  const items = data.map(row => {
    const images = (row.gallery_images as string[]).map(contentUrl).filter((url): url is string => url !== null);
    return {
      id: row.id, title: row.title, subtitle: row.summary, createdAt: row.created_at,
      coverImageUrl: contentUrl(row.image_url) ?? images[0] ?? null,
      ...(id && {
        bodyHtml: renderContentBody(row.body),
        linkUrl: contentUrl(row.link_url),
        images: images.map(imageUrl => ({ imageUrl })),
      }),
    };
  });
  return Response.json(id ? items[0] : { items }, { headers });
}
