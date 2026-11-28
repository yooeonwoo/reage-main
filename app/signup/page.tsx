import { localPath } from '@/lib/forms';
import { StoreFrame } from '@/app/ui';
import { SignupForm } from './signup-form';

export const metadata = { title: '회원가입' };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const { returnTo } = await searchParams;
  return <StoreFrame title="회원가입" narrow><SignupForm returnTo={localPath(returnTo)} /></StoreFrame>;
}
