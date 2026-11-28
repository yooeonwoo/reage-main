'use client';

import { useActionState } from 'react';
import { applyForBusiness } from './actions';
import { Feedback } from '@/app/ui';

export function BusinessForm({ defaults }: { defaults?: { business_name: string; business_number: string; region: string } }) {
  const [state, action, pending] = useActionState(applyForBusiness, {});
  return <form action={action} className="panel stack">
    <label>사업장명<input name="businessName" maxLength={120} defaultValue={defaults?.business_name} required /></label>
    <div className="grid">
      <label>사업자등록번호<input name="businessNumber" inputMode="numeric" maxLength={14} placeholder="000-00-00000" defaultValue={defaults?.business_number} required /></label>
      <label>사업장 소재지<input name="region" maxLength={30} placeholder="예시 서울특별시" defaultValue={defaults?.region} required /></label>
    </div>
    <label>사업자등록증 (PDF, JPG, PNG · 최대 4MB)<input name="document" type="file" accept="application/pdf,image/jpeg,image/png" required /></label>
    <Feedback {...state} />
    <div><button disabled={pending}>{pending ? '서류 제출 중' : '심사 신청'}</button></div>
  </form>;
}
