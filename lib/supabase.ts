import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { emailPattern, loginIdPattern } from './forms';

export function configuredAdminLogin() {
  const id = process.env.REAGE_ADMIN_LOGIN_ID?.trim().toLowerCase();
  const email = process.env.REAGE_ADMIN_LOGIN_EMAIL?.trim().toLowerCase();
  if (id && email && loginIdPattern.test(id) && emailPattern.test(email)) return { id, email };
  return null;
}

export function supabaseSettings() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export async function supabase() {
  const settings = supabaseSettings();
  if (!settings) return null;
  const jar = await cookies();
  return createServerClient(settings.url, settings.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(entries) {
        try {
          for (const { name, value, options } of entries) jar.set(name, value, options);
        } catch {
          // The proxy refreshes cookies for Server Components.
        }
      },
    },
  });
}

export async function session() {
  const db = await supabase();
  if (!db) return { db: null, user: null };
  const { data: { user } } = await db.auth.getUser();
  return { db, user };
}

export async function requireUser(returnTo: string) {
  const { db, user } = await session();
  if (!db || !user) redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  return { db, user };
}

export async function requireAdmin() {
  const context = await requireUser('/admin');
  const { data } = await context.db.rpc('is_reage_admin');
  if (data !== true) redirect('/mypage?notice=admin');
  return context;
}

export async function requireProfessional(returnTo = '/professional') {
  const context = await requireUser(returnTo);
  const { data } = await context.db.rpc('can_access_reage_professional');
  if (data !== true) redirect('/mypage/business');
  return context;
}
