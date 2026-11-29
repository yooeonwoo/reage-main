'use server';

import { revalidatePath } from 'next/cache';
import { field, type FormState } from '@/lib/forms';
import { requireAdmin } from '@/lib/supabase';

function seoulDate(value: string) {
  if (!value) return null;
  const date = new Date(value + '+09:00');
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}

export async function saveCoupon(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const code = field(form, 'code').toUpperCase();
  const title = field(form, 'title');
  const discount_type = field(form, 'discountType');
  const discount = field(form, 'discount');
  const minimum = field(form, 'minimum');
  const starts_at = seoulDate(field(form, 'start'));
  const ends_at = seoulDate(field(form, 'end'));
  const discount_value = Number(discount);
  if (!/^[A-Z0-9_-]{3,40}$/.test(code) || !title || title.length > 120 || !['fixed','percent'].includes(discount_type) ||
      !/^\d{1,9}$/.test(discount) || discount_value < 1 || (discount_type === 'percent' && discount_value > 100) ||
      !/^\d{1,9}$/.test(minimum) || starts_at === undefined || ends_at === undefined || (starts_at && ends_at && starts_at >= ends_at)) {
    return { error: '쿠폰 코드, 할인 금액 및 사용 기간을 확인해 주세요.' };
  }
  const values = { code, title, discount_type, discount_value, minimum_total: Number(minimum), starts_at, ends_at, active: form.has('active') };
  const query = id ? db.from('reage_coupons').update(values).eq('id', id) : db.from('reage_coupons').insert(values);
  const { data, error } = await query.select('id').maybeSingle();
  if (error || !data) return { error: error?.code === '23505' ? '이미 사용 중인 쿠폰 코드입니다.' : '쿠폰을 저장할 수 없습니다.' };
  revalidatePath('/admin/coupons');
  return { success: '쿠폰을 저장했습니다.' };
}
