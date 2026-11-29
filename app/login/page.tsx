import { localPath } from '@/lib/forms';
import { configuredAdminLogin } from '@/lib/supabase';
import { AuthFrame } from './auth-frame';
import { LoginForm } from './login-form';

export const metadata = { title: '로그인' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ returnTo?: string; notice?: string }> }) {
  const { returnTo, notice } = await searchParams;
  const loginIdScope = process.env.SUPABASE_SECRET_KEY ? 'all' : configuredAdminLogin() ? 'admin' : 'email';
  return <AuthFrame title="Sign In" english>
    {notice === 'confirmation' && <p className="message error" role="alert">인증 링크가 만료되었거나 확인할 수 없습니다. 가입을 완료한 경우 로그인해 주세요.</p>}
    {notice === 'password-reset' && <p className="message success" role="status">비밀번호를 변경했습니다. 새 비밀번호로 로그인해 주세요.</p>}
    <LoginForm returnTo={localPath(returnTo)} loginIdScope={loginIdScope} />
  </AuthFrame>;
}
