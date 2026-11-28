import { StoreFrame } from '@/app/ui';
import { requireUser } from '@/lib/supabase';

export const metadata = { title: '주문 내역' };

export default async function OrdersPage() {
  await requireUser('/orders');
  return <StoreFrame title="주문 내역" narrow><p className="panel">주문 내역 기능은 준비 중입니다.</p><a href="/mypage">마이페이지로 돌아가기</a></StoreFrame>;
}
