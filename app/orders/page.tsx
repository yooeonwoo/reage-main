import { StoreFrame } from '@/app/ui';
import { requireUser } from '@/lib/supabase';
import { currency } from '@/lib/catalog';
import { isOrderStatus, orderLabels } from '@/app/admin/orders/status';

export const metadata = { title: '주문 내역' };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { db, user } = await requireUser('/orders');
  const { page } = await searchParams;
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  const { data, count, error } = await db.from('reage_orders')
    .select('id,order_number,status,total,created_at,carrier,tracking_number,payment_provider,payment_mode,payment_status,refunded_amount', { count: 'exact' }).eq('user_id', user.id)
    .order('created_at', { ascending: false }).order('id').range(index * 20, index * 20 + 19);
  return <StoreFrame title="주문 내역" narrow>
    {error ? <p role="alert" className="message error">주문을 불러올 수 없습니다.</p>
      : data.length ? data.map(order => <article className="panel" key={order.id}>
        <h2>{order.order_number}{order.payment_mode === 'test' && ' (테스트)'}</h2>
        <p>{new Date(order.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })} · {isOrderStatus(order.status) ? orderLabels[order.status] : order.status} · {currency.format(order.total)}</p>
        {order.tracking_number && <p>{order.carrier} {order.tracking_number}</p>}
        {order.refunded_amount > 0 && <p>환불 완료 금액 {currency.format(order.refunded_amount)}</p>}
        {order.payment_provider === 'toss_card' && <a href={`/payment/${order.order_number}`}>
          {order.payment_status === 'pending' ? '결제하기' : order.payment_status === 'confirming' ? '결제 결과 확인' : '결제 상세'}
        </a>}
      </article>) : <p className="panel">주문 내역이 없습니다.</p>}
    <div className="links">
      <a href="/mypage">마이페이지로 돌아가기</a>
      {index > 0 && <a href={`?page=${index - 1}`}>이전 목록</a>}
      {(count ?? 0) > (index + 1) * 20 && <a href={`?page=${index + 1}`}>다음 목록</a>}
    </div>
  </StoreFrame>;
}
