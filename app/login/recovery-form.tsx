'use client';

import { useActionState } from 'react';
import { requestPasswordReset, setNewPassword } from '@/app/password-actions';
import { Feedback } from '@/app/ui';

export function RecoveryForm({ update = false, returnTo }: { update?: boolean; returnTo: string }) {
  const [state, action, pending] = useActionState(update ? setNewPassword : requestPasswordReset, {});
  const query = new URLSearchParams({ returnTo }).toString();
  return <>
    {state.success ? <Feedback {...state} /> : <form action={action} className="reage-auth-form">
      <input type="hidden" name="returnTo" value={returnTo} />
      {update ? <>
        <label className="reage-auth-field"><span>새 비밀번호</span><input name="password" placeholder="새 비밀번호" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
        <label className="reage-auth-field"><span>새 비밀번호 확인</span><input name="passwordConfirm" placeholder="새 비밀번호 확인" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
      </> : <label className="reage-auth-field"><span>가입 이메일</span><input name="email" placeholder="가입 이메일" type="email" maxLength={254} autoComplete="email" required /></label>}
      <Feedback {...state} />
      <button disabled={pending}>{pending ? '처리 중' : update ? '비밀번호 변경' : '재설정 메일 받기'}</button>
    </form>}
    <div className="reage-auth-links">
      <p><a href={update ? `/forgot-password?${query}` : `/login?${query}`}>{update ? '재설정 메일 다시 요청' : '로그인으로 돌아가기'}</a></p>
    </div>
  </>;
}
