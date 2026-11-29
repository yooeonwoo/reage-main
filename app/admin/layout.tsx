import type { ReactNode } from 'react';
import { BrandLogo } from '@/app/brand-logo';
import { requireAdmin } from '@/lib/supabase';
import { AdminBreadcrumb, AdminNavigation } from './navigation';
import './operations.css';

export const metadata = { title: '관리자' };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <div className="ops">
    <header className="ops-header"><div className="ops-header-inner">
      <a className="wordmark" href="/admin" aria-label="레아쥬 관리자 홈"><BrandLogo decorative /></a>
      <AdminNavigation />
      <a href="/">공개 홈페이지</a>
    </div></header>
    <main className="ops-main"><AdminBreadcrumb />{children}</main>
  </div>;
}
