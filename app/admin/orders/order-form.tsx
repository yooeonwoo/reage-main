'use client';

import { useActionState } from 'react';
import { Feedback } from '@/app/ui';
import { updateOrder } from './actions';
import { orderLabels, orderTransitions, type OrderStatus } from './status';

export function OrderForm({ id, status }: { id: string; status: OrderStatus }) {
  const [state, action, saving] = useActionState(updateOrder.bind(null, id, status), {});
  const transitions = orderTransitions[status];
  if (!transitions.length) return null;
  return <form action={action} className="panel stack">
    <label>변경할 상태<select name="status" defaultValue={transitions[0]}>
      {transitions.map(value => <option key={value} value={value}>{orderLabels[value]}</option>)}
    </select></label>
    {status === 'preparing' && <div className="grid">
      <label>택배사<input name="carrier" maxLength={40} required /></label>
      <label>운송장 번호<input name="tracking" maxLength={60} required /></label>
    </div>}
    <Feedback {...state} />
    <div><button disabled={saving}>{saving ? '저장 중' : '상태 변경'}</button></div>
  </form>;
}
