import { session } from '@/lib/supabase';

export async function GET() {
  const { user } = await session();
  return Response.json({ signedIn: Boolean(user) }, { headers: { 'Cache-Control': 'private, no-store' } });
}
