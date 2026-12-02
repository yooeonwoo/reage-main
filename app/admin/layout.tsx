import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/supabase';
import { AdminBreadcrumb, AdminNavigation } from './navigation';
import './operations.css';

export const metadata = { title: '관리자' };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="ops">
      <AdminNavigation />
      <main className="ops-main">
        <AdminBreadcrumb />
        {children}
      </main>
    </div>
  );
}
