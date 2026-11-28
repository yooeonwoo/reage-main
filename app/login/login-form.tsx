'use client';

import { useActionState } from 'react';
import { logIn } from '@/app/auth-actions';
import { Feedback } from '@/app/ui';

export function LoginForm({ returnTo }: { returnTo: string }) {
  const [state, action, pending] = useActionState(logIn, {});
  return <form action={action} className="panel stack">
    <input type="hidden" name="returnTo" value={returnTo} />
    <label>아이디 또는 이메일<input name="identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
    <label>비밀번호<input name="password" type="password" autoComplete="current-password" required /></label>
    <Feedback {...state} />
    <div className="links"><button disabled={pending}>{pending ? '로그인 중' : '로그인'}</button><a href={`/signup?returnTo=${encodeURIComponent(returnTo)}`}>회원가입</a></div>
  </form>;
}
