import { notFound } from 'next/navigation';
import { StoreFrame } from '@/app/ui';
import { currency } from '@/lib/catalog';
import { requireUser } from '@/lib/supabase';
import { paymentConfig } from '@/lib/toss-payment';
import { ConfirmForm } from '../confirm-form';
import { TossButton } from '../toss-button';

export const metadata = { title: '주문 결제' };

export default async function Payment({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  if (!/^REAGE-[a-f\d]{32}$/i.test(number)) notFound();
  const { db, user } = await requireUser(`/payment/${number}`);
  const config = paymentConfig();
  const { data, error } = await db.from('reage_orders')
    .select('order_number,created_at,total,subtotal,discount,shipping_fee,payment_mode,payment_status,status,reage_order_items(id,product_name,quantity,unit_price)')
    .eq('order_number', number).eq('user_id', user.id).eq('payment_provider', 'toss_card').maybeSingle();
  if (error) return <StoreFrame title="주문 결제" narrow><p className="message error" role="alert">주문을 불러올 수 없습니다.</p></StoreFrame>;
  if (!data) notFound();
  const first = data.reage_order_items[0]?.product_name ?? '레아쥬 제품';
  const orderName = (first + (data.reage_order_items.length > 1 ? ` 외 ${data.reage_order_items.length - 1}건` : '')).slice(0, 90);
  const canPay = config && config.mode === data.payment_mode;
  const expired = Date.now() - new Date(data.created_at).getTime() >= 1800000;
  return <StoreFrame title="주문 결제" narrow>
    <section className="panel">
      <h2>주문 {data.order_number}</h2>
      <ul>{data.reage_order_items.map(item => <li key={item.id}>{item.product_name} · {item.quantity}개 · {currency.format(item.quantity * item.unit_price)}</li>)}</ul>
      <p>상품 금액 {currency.format(data.subtotal ?? 0)}<br />쿠폰 할인 {currency.format(data.discount)}<br />
        배송비 {currency.format(data.shipping_fee)}</p>
      <p><strong>결제 금액 {currency.format(data.total)}</strong></p>
      {data.payment_status === 'pending' && (
        data.status !== 'awaiting_payment' || expired ? <p className="message">결제 가능 시간이 지났습니다. 장바구니에서 새 주문을 만들어 주세요.</p>
        : canPay ? <TossButton clientKey={config.clientKey} customerKey={user.id} orderId={number}
          orderName={orderName} amount={data.total} site={config.site} test={config.mode === 'test'} />
        : <p className="message">이 주문의 결제 설정을 확인할 수 없습니다.</p>
      )}
      {data.payment_status === 'paid' && <p className="message success" role="status">결제가 완료되었습니다.</p>}
      {data.payment_status === 'failed' && <p className="message error" role="alert">결제가 승인되지 않았습니다.</p>}
      {data.payment_status === 'partially_refunded' && <p className="message">일부 금액이 환불됐습니다.</p>}
      {data.payment_status === 'refunded' && <p className="message">전액이 환불됐습니다.</p>}
    </section>
    {data.payment_status === 'confirming' && canPay && <ConfirmForm order={number} />}
    <div className="links"><a href="/orders">주문 내역</a><a href="/cart">장바구니</a></div>
  </StoreFrame>;
}
