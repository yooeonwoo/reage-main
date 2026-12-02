import { instructorIdPattern, instructorImageBucket, instructorKind } from '@/lib/instructors';
import { supabase } from '@/lib/supabase';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (!instructorIdPattern.test(id)) return new Response(null, { status: 404, headers });
  const db = await supabase();
  if (!db) return new Response(null, { status: 503, headers });

  const { data, error } = await db.from('reage_admin_content').select('image_url')
    .eq('kind', instructorKind).eq('id', id).maybeSingle();
  if (error) return new Response(null, { status: 503, headers });
  if (!data?.image_url?.startsWith(`${id}/`)) return new Response(null, { status: 404, headers });

  const { data: photo, error: photoError } = await db.storage.from(instructorImageBucket).download(data.image_url);
  if (photoError || !photo || !['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) {
    return new Response(null, { status: 404, headers });
  }
  return new Response(photo, { headers: { ...headers, 'Content-Type': photo.type } });
}
