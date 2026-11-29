'use client';

import { useActionState } from 'react';
import { Feedback } from '@/app/ui';
import { confirmCheckout } from './actions';

export function ConfirmForm({ order, paymentKey, amount }: { order: string; paymentKey?: string; amount?: number }) {
  const [state, action, pending] = useActionState(confirmCheckout.bind(null, order), {});
  return <form action={action} className="panel stack">
    {paymentKey && <input type="hidden" name="paymentKey" value={paymentKey} />}
    {amount !== undefined && <input type="hidden" name="amount" value={amount} />}
    <Feedback {...state} />
    <div><button disabled={pending}>{pending ? '확인 중' : paymentKey ? '결제 승인' : '결제 결과 재확인'}</button></div>
  </form>;
}
