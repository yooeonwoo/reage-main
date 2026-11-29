'use client';

import { useActionState } from 'react';
import { Feedback } from '@/app/ui';
import { saveCoupon } from './actions';

type Coupon = {
  id: string; title: string; code: string; discount_type: string; discount_value: number; minimum_total: number;
  starts_at: string | null; ends_at: string | null; active: boolean;
};

function localDate(date?: string | null) {
  if (!date) return '';
  return new Date(Date.parse(date) + 32400000).toISOString().slice(0, 16);
}

export function CouponForm({ item }: { item?: Coupon }) {
  const [state, action, saving] = useActionState(saveCoupon.bind(null, item?.id ?? null), {});
  return <form className="panel stack" action={action}>
    <div className="grid">
      <label>쿠폰 이름<input name="title" defaultValue={item?.title} maxLength={120} required /></label>
      <label>쿠폰 코드<input name="code" defaultValue={item?.code} minLength={3} maxLength={40} required /></label>
      <label>할인 유형<select name="discountType" defaultValue={item?.discount_type ?? 'fixed'}><option value="fixed">정액</option><option value="percent">정률</option></select></label>
      <label>할인값 (원 또는 %)<input name="discount" type="number" min={1} max={999999999} defaultValue={item?.discount_value} required /></label>
      <label>최소 주문 금액 (원)<input name="minimum" type="number" min={0} max={999999999} defaultValue={item?.minimum_total ?? 0} required /></label>
      <label>시작일 (한국 시간)<input name="start" type="datetime-local" defaultValue={localDate(item?.starts_at)} /></label>
      <label>종료일 (한국 시간)<input name="end" type="datetime-local" defaultValue={localDate(item?.ends_at)} /></label>
    </div>
    <label className="check"><input type="checkbox" name="active" defaultChecked={item?.active} />활성</label>
    <Feedback {...state} /><div><button disabled={saving}>{saving ? '저장 중' : '쿠폰 저장'}</button></div>
  </form>;
}
