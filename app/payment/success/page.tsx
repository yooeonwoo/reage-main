import { StoreFrame } from '@/app/ui';
import { currency } from '@/lib/catalog';
import { requireUser } from '@/lib/supabase';
import { ConfirmForm } from '../confirm-form';

export default async function PaymentSuccess({ searchParams }: {
  searchParams: Promise<{ orderId?: string; paymentKey?: string; amount?: string }>;
}) {
  const { orderId, paymentKey, amount } = await searchParams;
  if (typeof orderId !== 'string' || !/^REAGE-[a-f\d]{32}$/i.test(orderId) ||
      typeof paymentKey !== 'string' || !paymentKey || paymentKey.length > 200 ||
      typeof amount !== 'string' || !/^\d{3,10}$/.test(amount)) {
    return <StoreFrame title="결제 확인" narrow><p className="message error" role="alert">결제 응답을 확인할 수 없습니다.</p><a href="/orders">주문 내역</a></StoreFrame>;
  }
  const { db, user } = await requireUser(`/payment/${orderId}`);
  const { data } = await db.from('reage_orders').select('total').eq('order_number', orderId).eq('user_id', user.id).eq('payment_provider','toss_card').maybeSingle();
  if (!data || data.total !== Number(amount)) return <StoreFrame title="결제 확인" narrow>
    <p className="message error" role="alert">주문 정보와 결제 금액이 일치하지 않습니다.</p><a href="/orders">주문 내역</a>
  </StoreFrame>;
  return <StoreFrame title="결제 확인" narrow intro={`${currency.format(data.total)} 결제를 승인하려면 아래 버튼을 눌러 주세요.`}>
    <ConfirmForm order={orderId} paymentKey={paymentKey} amount={data.total} />
  </StoreFrame>;
}
