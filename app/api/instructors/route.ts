import { instructorIdPattern, instructorImagePath, instructorKind } from '@/lib/instructors';
import { supabase } from '@/lib/supabase';
import { isPublicImageUrl } from '@/lib/uploads';

const headers = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id');
  if (id !== null && !instructorIdPattern.test(id)) return Response.json({ error: 'Not found' }, { status: 404, headers });
  const db = await supabase();
  if (!db) return Response.json({ error: 'Unavailable' }, { status: 503, headers });

  const query = db.from('reage_admin_content')
    .select('id,title,summary,body,image_url,link_url,created_at')
    .eq('kind', instructorKind).eq('published', true);
  const { data, error } = id
    ? await query.eq('id', id).limit(1)
    : await query.order('display_order').order('created_at', { ascending: false }).order('id').limit(200);
  if (error) return Response.json({ error: 'Unavailable' }, { status: 503, headers });
  if (id && data.length === 0) return Response.json({ error: 'Not found' }, { status: 404, headers });

  const items = data.map(row => ({
    id: row.id,
    name: row.title,
    description: row.summary,
    imageUrl: row.image_url ? instructorImagePath(row.id, row.image_url) : null,
    ...(id && {
      body: row.body,
      linkUrl: row.link_url && isPublicImageUrl(row.link_url) ? row.link_url : null,
      createdAt: row.created_at,
    }),
  }));
  return Response.json(id ? items[0] : { items }, { headers });
}
