import { StoreFrame } from '@/app/ui';
import { localPath } from '@/lib/forms';
import { LoginForm } from './login-form';

export const metadata = { title: '로그인' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ returnTo?: string; notice?: string }> }) {
  const { returnTo, notice } = await searchParams;
  return <StoreFrame title="로그인" narrow>
    {notice === 'confirmation' && <p className="message error" role="alert">인증 링크가 만료되었거나 확인할 수 없습니다. 가입을 완료한 경우 로그인해 주세요.</p>}
    <LoginForm returnTo={localPath(returnTo)} />
  </StoreFrame>;
}
