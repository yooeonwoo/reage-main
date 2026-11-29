'use client';

import { useActionState } from 'react';
import { Feedback } from '@/app/ui';
import { refundOrder } from './refund-actions';

export function RefundForm({ order, request, maximum, retry = false }: { order: string; request: string; maximum: number; retry?: boolean }) {
  const [state, action, busy] = useActionState(refundOrder.bind(null, order, request, retry), {});
  return <form action={action} className="stack">
    {!retry && <div className="grid">
      <label>환불 금액 (원)<input name="amount" type="number" min={1} max={maximum} defaultValue={maximum} required /></label>
      <label>환불 사유<input name="reason" maxLength={200} required /></label>
    </div>}
    <Feedback {...state} />
    <div><button disabled={busy}>{busy ? '처리 중' : retry ? '이 환불 다시 확인' : '환불 요청'}</button></div>
  </form>;
}
