import { cookies } from 'next/headers';
import { supabase } from './supabase';

export const recoveryCookie = 'reage-password-recovery';
export const recoveryPath = '/reset-password';

export async function recoverySession() {
  const jar = await cookies();
  const hint = jar.get(recoveryCookie)?.value;
  if (!hint) return null;

  const db = await supabase();
  if (!db) return null;
  const result = await db.auth.getClaims();
  const sessionId = result.data?.claims.session_id;
  return typeof sessionId === 'string' && sessionId === hint ? { db, jar } : null;
}
