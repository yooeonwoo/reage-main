import { contentIdPattern, contentImagePattern, editorialBucket } from '@/lib/public-content';
import { supabase } from '@/lib/supabase';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; filename: string }> }) {
  const { id, filename } = await params;
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (!contentIdPattern.test(id) || !contentImagePattern.test(filename)) return new Response(null, { status: 404, headers });
  const db = await supabase();
  if (!db) return new Response(null, { status: 503, headers });
  const { data, error } = await db.storage.from(editorialBucket).download(`${id}/${filename}`);
  if (error || !data || !['image/jpeg', 'image/png', 'image/webp'].includes(data.type)) {
    return new Response(null, { status: 404, headers });
  }
  return new Response(data, { headers: { ...headers, 'Content-Type': data.type } });
}
