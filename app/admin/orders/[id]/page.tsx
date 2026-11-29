import { notFound } from 'next/navigation';
import { currency } from '@/lib/catalog';
import { requireAdmin } from '@/lib/supabase';
import { OrderForm } from '../order-form';
import { isOrderStatus, orderLabels } from '../status';

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) notFound();
  const { db } = await requireAdmin();
  const [order, events] = await Promise.all([
    db.from('reage_orders').select('id,order_number,recipient,phone,delivery_address,status,total,carrier,tracking_number,reage_order_items(id,product_name,unit_price,quantity)').eq('id', id).maybeSingle(),
    db.from('reage_order_status_history').select('id,old_status,new_status,created_at').eq('order_id', id).order('created_at', { ascending: false }).limit(100),
  ]);
  if (order.error) return <p className="message error" role="alert">주문 상세를 불러올 수 없습니다.</p>;
  if (!order.data) notFound();
  const row = order.data;
  return <>
    <h1>주문 {row.order_number}</h1>
    <section className="panel">
      <h2>{isOrderStatus(row.status) ? orderLabels[row.status] : row.status} · {currency.format(row.total)}</h2>
      <p>{row.recipient} · {row.phone}<br />{row.delivery_address}</p>
      {row.tracking_number && <p>{row.carrier} {row.tracking_number}</p>}
      <ul>{row.reage_order_items.map(item => <li key={item.id}>{item.product_name} · {item.quantity}개 · {currency.format(item.unit_price)}</li>)}</ul>
    </section>
    {isOrderStatus(row.status) && <OrderForm key={row.status} id={id} status={row.status} />}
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
