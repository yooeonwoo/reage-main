import { NextResponse, type NextRequest } from 'next/server';
import { localPath } from '@/lib/forms';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const db = await supabase();
  const code = params.get('code');
  const token = params.get('token_hash');
  const site = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
  const result = code ? await db?.auth.exchangeCodeForSession(code)
    : token ? await db?.auth.verifyOtp({ token_hash: token, type: 'email' }) : null;
  if (result && !result.error) return NextResponse.redirect(new URL(localPath(params.get('next') ?? undefined), site));
  return NextResponse.redirect(new URL('/login?notice=confirmation', site));
}
