import { AuthFrame } from '@/app/login/auth-frame';
import { RecoveryForm } from '@/app/login/recovery-form';
import { localPath } from '@/lib/forms';

export const metadata = { title: '비밀번호 재설정' };

export default async function ForgotPassword({ searchParams }: { searchParams: Promise<{ returnTo?: string; notice?: string }> }) {
  const { returnTo, notice } = await searchParams;
  return <AuthFrame title="비밀번호 재설정">
    {notice === 'expired' && <p className="message error" role="alert">재설정 링크가 만료되었거나 확인되지 않았습니다. 새 링크를 요청해 주세요.</p>}
    <p className="reage-auth-intro">가입할 때 사용한 이메일 주소를 입력해 주세요.</p>
    <RecoveryForm returnTo={localPath(returnTo)} />
  </AuthFrame>;
}
