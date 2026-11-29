'use server';

import { createClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { field, emailPattern, loginIdPattern, localPath, type FormState } from '@/lib/forms';
import { configuredAdminLogin, supabase, supabaseSettings } from '@/lib/supabase';

const termsVersion = '2026-11-28';

export async function checkLoginId(value: string): Promise<FormState> {
  const loginId = value.trim().toLowerCase();
  if (!loginIdPattern.test(loginId)) return { error: '아이디는 영문으로 시작하는 4~20자의 영문, 숫자, 밑줄을 사용해 주세요.' };
  const db = await supabase();
  const result = await db?.rpc('reage_login_id_available', { value: loginId });
  if (!result || result.error) return { error: '아이디 확인을 이용할 수 없습니다. 잠시 후 다시 시도해 주세요.' };
  return result.data === true ? { success: '사용 가능한 아이디입니다.' } : { error: '이미 사용 중인 아이디입니다.' };
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const login_id = field(form, 'loginId').toLowerCase();
  const email = field(form, 'email').toLowerCase();
  const password = form.get('password');
  const full_name = field(form, 'name');
  const phone = field(form, 'phone').replaceAll('-', '').replaceAll(' ', '');
  const postal_code = field(form, 'postalCode');
  const address = field(form, 'address');
  const address_detail = field(form, 'addressDetail');
  const member_type = field(form, 'memberType');
  const agreed = form.get('terms') === 'yes' && form.get('privacy') === 'yes';

  if (!agreed) return { error: '이용약관과 개인정보 수집·이용에 동의해 주세요.' };
  if (!loginIdPattern.test(login_id) || !emailPattern.test(email) || email.length > 254) return { error: '아이디와 이메일을 확인해 주세요.' };
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72 || password !== form.get('passwordConfirm')) {
    return { error: '비밀번호를 8~72자로 입력하고 확인란과 맞춰 주세요.' };
  }
  if (!full_name || full_name.length > 80 || !/^\d{9,11}$/.test(phone) || !/^\d{5}$/.test(postal_code) ||
      !address || address.length > 200 || address_detail.length > 120 || !['general', 'business'].includes(member_type)) {
    return { error: '이름, 연락처, 주소와 회원 유형을 확인해 주세요.' };
  }

  const db = await supabase();
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!db || !site) return { error: '회원가입 연결을 준비 중입니다.' };
  const available = await checkLoginId(login_id);
  if (available.error) return available;
  const next = member_type === 'business' ? '/mypage/business' : localPath(field(form, 'returnTo'));
  const callback = new URL('/auth/callback', site);
  callback.searchParams.set('next', next);
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: callback.toString(),
      data: { reage_signup: {
        login_id, full_name, phone, postal_code, address, address_detail, member_type, terms: termsVersion,
        marketing_email: form.get('marketingEmail') === 'yes',
        marketing_sms: form.get('marketingSms') === 'yes',
      } },
    },
  });
  if (error) {
    const message = error.status === 429 ? '가입 요청이 많습니다. 잠시 후 다시 시도해 주세요.' : '가입을 완료하지 못했습니다. 입력 정보를 확인하거나 잠시 후 다시 시도해 주세요.';
    return { error: message };
  }
  // A verified session exists immediately only when confirmation is disabled.
  if (data.session) redirect(next);
  return { success: '입력한 이메일을 확인해 주세요. 인증 링크를 열면 가입을 완료할 수 있습니다.' };
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const identifier = field(form, 'identifier').toLowerCase();
  const password = form.get('password');
  if (!identifier || typeof password !== 'string' || !password || password.length > 1024) return { error: '로그인 정보를 입력해 주세요.' };
  const db = await supabase();
  if (!db) return { error: '로그인 연결을 준비 중입니다.' };
  const adminLogin = configuredAdminLogin();
  let email = adminLogin?.id === identifier ? adminLogin.email : identifier;
  if (!email.includes('@')) {
    const config = supabaseSettings();
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!config || !key) return { error: '이메일로 로그인해 주세요.' };
    if (!loginIdPattern.test(identifier)) return { error: '아이디 또는 비밀번호를 확인해 주세요.' };
    const elevated = createClient(config.url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const lookup = await elevated.rpc('reage_login_email', { value: identifier });
    if (lookup.error) return { error: '지금은 이메일로 로그인해 주세요.' };
    if (typeof lookup.data !== 'string') return { error: '아이디 또는 비밀번호를 확인해 주세요.' };
    email = lookup.data;
  }
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'email_not_confirmed') return { error: '이메일 인증을 완료한 후 로그인해 주세요.' };
    if (error.status === 429) return { error: '잠시 후 다시 시도해 주세요.' };
    return { error: '아이디 또는 비밀번호를 확인해 주세요.' };
  }
  redirect(localPath(field(form, 'returnTo')));
}

export async function logOut() {
  const db = await supabase();
  await db?.auth.signOut();
  redirect('/');
}
