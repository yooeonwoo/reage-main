import { StoreFrame } from '@/app/ui';
import { requireProfessional } from '@/lib/supabase';

export const metadata = { title: '주문' };

export default async function CheckoutPage() {
  await requireProfessional('/checkout');
  return <StoreFrame title="주문" narrow>
    <p className="panel">주문과 결제는 준비 중입니다.</p>
    <a href="/cart">장바구니로 돌아가기</a>
  </StoreFrame>;
}
