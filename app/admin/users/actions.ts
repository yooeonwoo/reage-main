'use server';

import { revalidatePath } from 'next/cache';
import { field, type FormState } from '@/lib/forms';
import { requireAdmin } from '@/lib/supabase';

export async function reviewBusiness(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const application = field(form, 'application');
  const decision = field(form, 'decision');
  const note = field(form, 'note');
  if (!['approved', 'rejected'].includes(decision) || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(application) ||
      note.length > 500 || (decision === 'rejected' && !note)) {
    return { error: '심사 결과를 선택하고 반려할 때는 이유를 입력해 주세요.' };
  }
  const { data, error } = await db.rpc('reage_review_application', { application, decision, note });
  if (error) return { error: '심사 결과를 저장할 수 없습니다.' };
  revalidatePath('/admin/users');
  if (data) revalidatePath('/admin/customers');
  return data ? { success: decision === 'approved' ? '승인했습니다.' : '반려했습니다.' } : { error: '이미 심사가 완료된 신청입니다.' };
}
