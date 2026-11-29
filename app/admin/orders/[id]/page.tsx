import { notFound } from 'next/navigation';
import { currency } from '@/lib/catalog';
import { requireAdmin } from '@/lib/supabase';
import { OrderForm } from '../order-form';
import { isOrderStatus, orderLabels } from '../status';
import { paymentConfig, paymentDb } from '@/lib/toss-payment';
import { RefundForm } from '../refund-form';

type RefundRow = { request_id: string; amount: number; reason: string; state: string; created_at: string };

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) notFound();
  const { db } = await requireAdmin();
  const [order, events] = await Promise.all([
    db.from('reage_orders').select('id,order_number,recipient,phone,delivery_address,status,total,carrier,tracking_number,payment_provider,payment_status,payment_mode,refunded_amount,reage_order_items(id,product_name,unit_price,quantity)').eq('id', id).maybeSingle(),
    db.from('reage_order_status_history').select('id,old_status,new_status,created_at').eq('order_id', id).order('created_at', { ascending: false }).limit(100),
  ]);
  if (order.error) return <p className="message error" role="alert">주문 상세를 불러올 수 없습니다.</p>;
  if (!order.data) notFound();
  const row = order.data;
  const config = paymentConfig();
  const canRefund = config && row.payment_provider === 'toss_card' && row.payment_mode === config.mode;
  const history = canRefund ? await paymentDb(config).rpc('reage_admin_refunds', { sale_id: id }) : null;
  const refunds = history?.data as RefundRow[] | null;
  const pendingRefund = refunds?.find(refund => refund.state === 'pending');
  const refundBalance = row.total - row.refunded_amount;
  return <>
    <h1>주문 {row.order_number}</h1>
    <section className="panel">
      <h2>{isOrderStatus(row.status) ? orderLabels[row.status] : row.status} · {currency.format(row.total)}</h2>
      <p>{row.recipient} · {row.phone}<br />{row.delivery_address}</p>
      {row.tracking_number && <p>{row.carrier} {row.tracking_number}</p>}
      <ul>{row.reage_order_items.map(item => <li key={item.id}>{item.product_name} · {item.quantity}개 · {currency.format(item.unit_price)}</li>)}</ul>
    </section>
    {isOrderStatus(row.status) && !(row.status === 'awaiting_payment' && row.payment_provider === 'toss_card') &&
      <OrderForm key={row.status} id={id} status={row.status} />}
    {row.payment_provider === 'toss_card' && <section className="panel stack">
      <div><h2>결제·환불 {row.payment_mode === 'test' ? '(테스트)' : ''}</h2>
        <p>환불 완료 금액 {currency.format(row.refunded_amount)}</p></div>
      {!canRefund && <p className="message">이 주문의 결제 설정을 확인할 수 없습니다.</p>}
      {history?.error && <p role="alert" className="message error">환불 이력을 확인할 수 없습니다.</p>}
      {refunds?.length ? <ul>{refunds.map(refund => <li key={refund.request_id}>{currency.format(refund.amount)} · {refund.reason} · {refund.state === 'pending' ? '확인 대기' : refund.state === 'rejected' ? '처리 불가' : '완료'}</li>)}</ul> : null}
      {canRefund && history && !history.error && (pendingRefund
        ? <RefundForm order={id} request={pendingRefund.request_id} maximum={refundBalance} retry />
        : refundBalance > 0 && ['paid','partially_refunded'].includes(row.payment_status) &&
          <RefundForm order={id} request={crypto.randomUUID()} maximum={refundBalance} />)}
    </section>}
    <section className="panel"><h2>상태 변경 이력</h2>
      {events.error ? <p className="message error" role="alert">변경 이력을 불러올 수 없습니다.</p>
        : !events.data.length ? <p>변경 이력이 없습니다.</p>
        : <ul>{events.data.map(event => <li key={event.id}>
          {new Date(event.created_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} · {isOrderStatus(event.old_status) ? orderLabels[event.old_status] : event.old_status}
          {' → '}{isOrderStatus(event.new_status) ? orderLabels[event.new_status] : event.new_status}
        </li>)}</ul>}
    </section>
  </>;
}
