import { session } from '@/lib/supabase';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { db, user } = await session();
  if (!db || !user || (await db.rpc('is_reage_admin')).data !== true) return new Response(null, { status: 404 });
  const { id } = await params;
  const { data } = await db.from('reage_business_applications').select('document_path').eq('id', id).maybeSingle();
  if (!data) return new Response(null, { status: 404 });
  const document = await db.storage.from('reage-business-documents').download(data.document_path);
  if (!document.data) return new Response(null, { status: 404 });
  const extension = /\.(pdf|png|jpg)$/.exec(data.document_path)?.[1] ?? 'bin';
  return new Response(document.data, { headers: {
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': `attachment; filename="business-registration.${extension}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  } });
}
