'use client';

import { useActionState } from 'react';
import { Feedback } from '@/app/ui';
import { reviewBusiness } from './actions';

export function ReviewForm({ id }: { id: string }) {
  const [state, action, busy] = useActionState(reviewBusiness, {});
  return <form action={action} className="stack">
    <input type="hidden" name="application" value={id} />
    <label>신청자에게 표시할 심사 메모<textarea name="note" rows={2} maxLength={500} placeholder="반려할 때 필수로 입력해 주세요." /></label>
    <Feedback {...state} />
    <div className="links">
      <button name="decision" value="approved" disabled={busy}>승인</button>
      <button name="decision" value="rejected" disabled={busy} className="secondary">반려</button>
    </div>
  </form>;
}
