'use server';

import { revalidatePath } from 'next/cache';
import { field, type FormState } from '@/lib/forms';
import { requireAdmin } from '@/lib/supabase';
import { matchesPayment, paymentConfig, paymentDb, tossRequest } from '@/lib/toss-payment';

type PreparedRefund = { id: string; paymentKey: string; amount: number; reason: string; state: string;
  orderNumber: string; total: number; balance: number; createdAt: string };
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

export async function refundOrder(order: string, request: string, retry: boolean, _: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireAdmin();
  const config = paymentConfig();
  if (!config || !uuid.test(order) || !uuid.test(request)) return { error: '결제 연동 설정 및 주문 정보를 확인해 주세요.' };
  const amount = retry ? 0 : Number(field(form,'amount'));
  const reason = retry ? '' : field(form,'reason');
  if (!retry && (!Number.isSafeInteger(amount) || amount < 1 || amount > 2147483647 || !reason || reason.length > 200)) {
    return { error: '환불 금액과 사유를 확인해 주세요.' };
  }
  const admin = paymentDb(config);
  const prepared = await admin.rpc('reage_prepare_refund', {
    sale_id: order, actor: user.id, request, refund_amount: amount, refund_reason: reason, mode: config.mode,
  });
  const refund = prepared.data as PreparedRefund | null;
  if (prepared.error || !refund) {
    revalidatePath(`/admin/orders/${order}`);
    return { error: '환불할 수 없습니다. 남은 금액과 진행 중인 환불을 확인해 주세요.' };
  }
  if (refund.state === 'completed') {
    revalidatePath(`/admin/orders/${order}`);
    return { success: '이미 완료된 환불입니다.' };
  }
  if (refund.state !== 'pending') return { error: '이 환불은 처리할 수 없습니다. 새 요청을 만들어 주세요.' };

  const keyPath = '/' + encodeURIComponent(refund.paymentKey);
  let result = await tossRequest(config, keyPath);
  const expectedBalance = refund.balance - refund.amount;
  const providerReason = `${refund.reason.slice(0, 150)} [REAGE:${refund.id}]`;
  if (!matchesPayment(result, refund.paymentKey, refund.orderNumber, refund.total)
      || ![expectedBalance, refund.balance].includes(result.balanceAmount)) {
    revalidatePath(`/admin/orders/${order}`);
    return { error: '토스페이먼츠 잔액을 확인해 주세요. 환불 요청을 확인 대기 상태로 저장했습니다.' };
  }
  if (result.balanceAmount === refund.balance && ['DONE','PARTIAL_CANCELED'].includes(result.status)) {
    if (result.isPartialCancelable === false && refund.amount < refund.balance) {
      const rejected = await admin.rpc('reage_reject_refund', { sale_id: order, refund_id: refund.id, verified_balance: result.balanceAmount });
      revalidatePath(`/admin/orders/${order}`);
      return { error: rejected.data === true ? '토스페이먼츠에서 전액 환불만 허용하는 결제입니다.' : '환불 상태를 다시 확인해 주세요.' };
    }
    result = await tossRequest(config, keyPath + '/cancel', { key: refund.id,
      body: { cancelReason: providerReason, cancelAmount: refund.amount, refundableAmount: refund.balance, currency: 'KRW' } });
  }
  const cancel = result?.cancels?.find(item => item.cancelReason === providerReason && item.cancelAmount === refund.amount && item.cancelStatus === 'DONE');
  if (matchesPayment(result, refund.paymentKey, refund.orderNumber, refund.total)
      && result.balanceAmount === expectedBalance && ['CANCELED','PARTIAL_CANCELED'].includes(result.status)
      && cancel) {
    const { data } = await admin.rpc('reage_finish_refund', { sale_id: order, refund_id: refund.id,
      transaction_ref: cancel.transactionKey, verified_balance: result.balanceAmount });
    if (data === true) {
      revalidatePath(`/admin/orders/${order}`);
      revalidatePath('/admin/orders');
      revalidatePath('/orders');
      return { success: '환불이 완료되었습니다.' };
    }
  }
  revalidatePath(`/admin/orders/${order}`);
  return { error: '토스페이먼츠 환불 결과를 아직 확인하지 못했습니다. 같은 환불 요청을 다시 확인해 주세요.' };
}
