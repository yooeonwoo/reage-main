import type { ReactNode } from 'react';
import { BrandLogo } from '@/app/brand-logo';
import { requireAdmin } from '@/lib/supabase';

export const metadata = { title: '관리자' };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>
    <header className="site-header"><div className="site-nav">
      <a className="wordmark" href="/admin" aria-label="레아쥬 관리자 홈"><BrandLogo decorative /></a>
      <nav aria-label="관리자 메뉴"><a href="/admin">관리자 홈</a><a href="/admin/users">회원·인증</a><a href="/admin/products">상품 관리</a><a href="/">공개 홈페이지</a></nav>
    </div></header>
    <main className="shell">{children}</main>
  </>;
}
