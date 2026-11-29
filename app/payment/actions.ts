'use server';

import { redirect } from 'next/navigation';
import { field, type FormState } from '@/lib/forms';
import { requireUser } from '@/lib/supabase';
import { matchesPayment, paymentConfig, paymentDb, tossRequest } from '@/lib/toss-payment';

type Prepared = { id: string; requestKey: string; state: 'confirming' | 'paid' | 'failed' };
type PendingContext = { secretRef: string; amount: number };

export async function confirmCheckout(number: string, _: FormState, form: FormData): Promise<FormState> {
  const next = `/payment/${encodeURIComponent(number)}`;
  const { db, user } = await requireUser(next);
  const config = paymentConfig();
  if (!config || !/^REAGE-[a-f\d]{32}$/i.test(number)) return { error: '결제 설정 또는 주문 번호를 확인해 주세요.' };
  const { data: order } = await db.from('reage_orders').select('total,payment_mode,payment_status')
    .eq('order_number', number).eq('user_id', user.id).eq('payment_provider', 'toss_card').maybeSingle();
  if (!order || order.payment_mode !== config.mode) return { error: '이 주문의 결제 정보를 확인할 수 없습니다.' };
  if (['paid','partially_refunded','refunded','failed'].includes(order.payment_status)) redirect(next);
  const admin = paymentDb(config);
  let secretRef = field(form, 'paymentKey');
  let amount = Number(field(form, 'amount'));
  if (!secretRef) {
    const recovery = await admin.rpc('reage_payment_context', { number, buyer: user.id, mode: config.mode });
    const pending = recovery.data as PendingContext | null;
    if (!pending || recovery.error) return { error: '재확인할 결제가 없습니다. 주문 내역에서 상태를 확인해 주세요.' };
    ({ secretRef, amount } = pending);
  }
  if (secretRef.length > 200 || /[\u0000-\u001f]/.test(secretRef) || !Number.isSafeInteger(amount) || amount < 100 || amount !== order.total) {
    return { error: '결제 승인 정보를 확인할 수 없습니다.' };
  }
  let result = await tossRequest(config, '/' + encodeURIComponent(secretRef));
  if (!matchesPayment(result, secretRef, number, amount) ||
      (order.payment_status === 'pending' && result.status !== 'IN_PROGRESS')) {
    return { error: '결제 인증 결과를 확인할 수 없습니다. 잠시 후 다시 확인해 주세요.' };
  }
  const prepared = await admin.rpc('reage_prepare_payment', { number, buyer: user.id, secret_ref: secretRef, amount, mode: config.mode });
  const payment = prepared.data as Prepared | null;
  if (!payment || prepared.error) return { error: '결제할 수 없는 주문입니다. 주문 금액, 재고 및 결제 가능 시간을 확인해 주세요.' };
  if (payment.state === 'paid') redirect(next);
  if (payment.state === 'failed') return { error: '승인되지 않은 결제입니다. 장바구니에서 새 주문을 만들어 주세요.' };

  if (result.status === 'IN_PROGRESS') {
    result = await tossRequest(config, '/confirm', { key: payment.requestKey, body: { paymentKey: secretRef, orderId: number, amount } });
    if (!matchesPayment(result, secretRef, number, amount) || result.status !== 'DONE') {
      result = await tossRequest(config, '/' + encodeURIComponent(secretRef));
    }
  }
  if (matchesPayment(result, secretRef, number, amount)) {
    const paid = result.status === 'DONE' && result.balanceAmount === amount;
    const failed = result.status === 'ABORTED' || result.status === 'EXPIRED';
    if (paid || failed) {
      const { data } = await admin.rpc('reage_finish_payment', { sale_id: payment.id, secret_ref: secretRef, outcome: paid ? 'paid' : 'failed' });
      if (data === true) redirect(next);
    }
  }
  return { error: '승인 결과를 아직 확인할 수 없습니다. 같은 주문에서 결제 결과를 다시 확인해 주세요.' };
}
