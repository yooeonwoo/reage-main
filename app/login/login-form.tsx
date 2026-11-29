'use client';

import { useActionState } from 'react';
import { logIn } from '@/app/auth-actions';
import { Feedback } from '@/app/ui';

export function LoginForm({ returnTo, loginIdScope }: { returnTo: string; loginIdScope: 'all' | 'admin' | 'email' }) {
  const [state, action, pending] = useActionState(logIn, {});
  const identifier = { all: '아이디 또는 이메일', admin: '이메일 또는 관리자 아이디', email: '이메일' }[loginIdScope];
  const query = new URLSearchParams({ returnTo }).toString();
  return <>
    <form action={action} className="reage-auth-form">
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className="reage-auth-field">
        <span>{identifier}</span>
        <input name="identifier" type={loginIdScope === 'email' ? 'email' : 'text'} autoComplete="username" autoCapitalize="none"
          spellCheck={false} placeholder={identifier} maxLength={254} required />
      </label>
      <label className="reage-auth-field">
        <span>비밀번호</span>
        <input name="password" type="password" autoComplete="current-password" placeholder="비밀번호" required />
      </label>
      <Feedback {...state} />
      <button disabled={pending}>{pending ? '로그인 중' : '로그인'}</button>
    </form>
    <div className="reage-auth-links">
      <p>아직 계정이 없으신가요? <a href={`/signup?${query}`}>회원가입</a></p>
      <a href={`/forgot-password?${query}`}>비밀번호 재설정</a>
    </div>
  </>;
}
