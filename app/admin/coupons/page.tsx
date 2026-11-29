import { requireAdmin } from '@/lib/supabase';
import { CouponForm } from './coupon-form';

export default async function AdminCoupons({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { db } = await requireAdmin();
  const { page } = await searchParams;
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  const { data, count, error } = await db.from('reage_coupons').select('id,title,code,discount_type,discount_value,minimum_total,starts_at,ends_at,active', { count: 'exact' })
    .order('created_at', { ascending: false }).order('id').range(index * 20, index * 20 + 19);
  return <><h1>쿠폰 관리</h1>
    <details className="panel"><summary>쿠폰 만들기</summary><CouponForm /></details>
    {error ? <p role="alert" className="message error">쿠폰 목록을 불러올 수 없습니다.</p>
      : data.length ? data.map(item => <details className="panel" key={item.id}><summary>{item.title} · {item.code} · {item.active ? '활성' : '비활성'}</summary><CouponForm item={item} /></details>)
        : <p className="panel">등록된 쿠폰이 없습니다.</p>}
    <div className="links">{index > 0 && <a href={`?page=${index - 1}`}>이전 목록</a>}{(count ?? 0) > (index + 1) * 20 && <a href={`?page=${index + 1}`}>다음 목록</a>}</div>
  </>;
}
