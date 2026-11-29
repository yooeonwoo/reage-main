'use server';

import { redirect } from 'next/navigation';
import { emailPattern, field, localPath, type FormState } from '@/lib/forms';
import { recoveryCookie, recoveryPath, recoverySession } from '@/lib/password-recovery';
import { supabase } from '@/lib/supabase';

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, 'email').toLowerCase();
  if (!emailPattern.test(email) || email.length > 254) return { error: '이메일 주소를 확인해 주세요.' };

  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const db = await supabase();
  if (!site || !db) return { error: '지금은 비밀번호 재설정 메일을 요청할 수 없습니다.' };

  const callback = new URL('/auth/callback', site);
  callback.searchParams.set('flow', 'recovery');
  callback.searchParams.set('next', localPath(field(form, 'returnTo')));
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: callback.toString() });
  if (error?.status === 429) return { error: '요청이 많습니다. 잠시 후 다시 시도해 주세요.' };
  // Keep the response identical for registered and unregistered email addresses.
  return { success: '가입한 이메일이면 재설정 링크가 발송됩니다. 이 브라우저에서 메일의 링크를 열어 주세요.' };
}

export async function setNewPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = form.get('password');
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72 || password !== form.get('passwordConfirm')) {
    return { error: '비밀번호를 8자 이상 입력하고 확인란과 맞춰 주세요.' };
  }
  const context = await recoverySession();
  if (!context) return { error: '재설정 링크가 만료되었거나 확인되지 않았습니다. 링크를 다시 요청해 주세요.' };

  const { db, jar } = context;
  const { error } = await db.auth.updateUser({ password });
  if (error) {
    return { error: error.code === 'same_password' ? '이전 비밀번호와 다른 비밀번호를 사용해 주세요.' : '비밀번호를 변경하지 못했습니다. 새 링크를 요청해 주세요.' };
  }
  jar.set(recoveryCookie, '', { path: recoveryPath, maxAge: 0, httpOnly: true });
  await db.auth.signOut();
  const params = new URLSearchParams({ returnTo: localPath(field(form, 'returnTo')), notice: 'password-reset' });
  redirect(`/login?${params.toString()}`);
}
