import { StoreFrame } from '@/app/ui';

export default async function PaymentFailure({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const retry = typeof order === 'string' && /^REAGE-[a-f\d]{32}$/i.test(order) ? `/payment/${order}` : '/orders';
  return <StoreFrame title="결제가 완료되지 않았습니다" narrow>
    <p className="panel">주문 상태를 확인한 후 다시 시도해 주세요.</p>
    <div className="links"><a href={retry}>주문 확인</a><a href="/cart">장바구니</a></div>
  </StoreFrame>;
}
