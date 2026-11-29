import { NextResponse, type NextRequest } from 'next/server';
import { localPath } from '@/lib/forms';
import { recoveryCookie, recoveryPath } from '@/lib/password-recovery';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const db = await supabase();
  const code = params.get('code');
  const token = params.get('token_hash');
  const site = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
  const next = localPath(params.get('next'));
  const flowId = params.get('sb_flow_id') ?? undefined;

  if (params.get('flow') === 'recovery') {
    const failed = new URL('/forgot-password', site);
    failed.searchParams.set('notice', 'expired');
    failed.searchParams.set('returnTo', next);
    if (!db) return NextResponse.redirect(failed);
    let accessToken: string | undefined;
    if (code) {
      let recoveryEvent = false;
      const { data: { subscription } } = db.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') recoveryEvent = true;
      });
      try {
        const { data, error } = await db.auth.exchangeCodeForSession(code, { flowId });
        if (!error && recoveryEvent) accessToken = data.session?.access_token;
      } finally {
        subscription.unsubscribe();
      }
    } else if (token) {
      const { data, error } = await db.auth.verifyOtp({ token_hash: token, type: 'recovery' });
      if (!error) accessToken = data.session?.access_token;
    }
    if (!accessToken) return NextResponse.redirect(failed);

    const result = await db.auth.getClaims(accessToken);
    const sessionId = result.data?.claims.session_id;
    if (typeof sessionId !== 'string') return NextResponse.redirect(failed);
    const destination = new URL(recoveryPath, site);
    destination.searchParams.set('returnTo', next);
    const response = NextResponse.redirect(destination);
    response.cookies.set(recoveryCookie, sessionId, {
      path: recoveryPath, maxAge: 600, httpOnly: true, sameSite: 'lax', secure: destination.protocol === 'https:',
    });
    return response;
  }

  const result = code ? await db?.auth.exchangeCodeForSession(code, { flowId })
    : token ? await db?.auth.verifyOtp({ token_hash: token, type: 'email' }) : null;
  if (result && !result.error) return NextResponse.redirect(new URL(next, site));
  return NextResponse.redirect(new URL('/login?notice=confirmation', site));
}
