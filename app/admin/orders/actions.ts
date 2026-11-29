'use server';

import { revalidatePath } from 'next/cache';
import { field, type FormState } from '@/lib/forms';
import { requireAdmin } from '@/lib/supabase';
import { isOrderStatus, orderTransitions, type OrderStatus } from './status';

export async function updateOrder(id: string, expected: OrderStatus, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const next_status = field(form, 'status');
  const carrier = field(form, 'carrier');
  const tracking = field(form, 'tracking');
  if (!isOrderStatus(expected) || !isOrderStatus(next_status) || !orderTransitions[expected].includes(next_status))
    return { error: '변경할 수 있는 주문 상태를 선택해 주세요.' };
  if (next_status === 'shipped' && (!carrier || !tracking || carrier.length > 40 || tracking.length > 60))
    return { error: '발송할 때 택배사와 운송장 번호를 입력해 주세요.' };
  const { data, error } = await db.rpc('reage_transition_order', { order_id: id, expected, next_status, carrier, tracking });
  if (error) return { error: '주문 상태를 저장할 수 없습니다.' };
  revalidatePath('/admin/orders');
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath('/admin/shipping');
  return data === true ? { success: '주문 상태를 변경했습니다.' } : { error: '다른 화면에서 주문이 변경되었습니다. 현재 상태를 확인해 주세요.' };
}
