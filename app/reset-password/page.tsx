import { redirect } from 'next/navigation';
import { AuthFrame } from '@/app/login/auth-frame';
import { RecoveryForm } from '@/app/login/recovery-form';
import { localPath } from '@/lib/forms';
import { recoverySession } from '@/lib/password-recovery';

export const metadata = { title: '새 비밀번호 설정' };

export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const [{ returnTo }, recovery] = await Promise.all([searchParams, recoverySession()]);
  const next = localPath(returnTo);
  if (!recovery) redirect(`/forgot-password?${new URLSearchParams({ returnTo: next, notice: 'expired' })}`);
  return <AuthFrame title="새 비밀번호 설정">
    <p className="reage-auth-intro">새 비밀번호를 8자 이상 입력해 주세요.</p>
    <RecoveryForm update returnTo={next} />
  </AuthFrame>;
}
