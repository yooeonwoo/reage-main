'use server';

import { redirect } from 'next/navigation';
import { field, type FormState } from '@/lib/forms';
import { requireUser } from '@/lib/supabase';
import { uploadExtension } from '@/lib/uploads';

export async function applyForBusiness(_: FormState, form: FormData): Promise<FormState> {
  const { db, user } = await requireUser('/mypage/business');
  const shop = field(form, 'businessName');
  const number = field(form, 'businessNumber').replaceAll('-', '').replaceAll(' ', '');
  const area = field(form, 'region');
  const file = form.get('document');
  if (!shop || shop.length > 120 || !/^\d{10}$/.test(number) || !area || area.length > 30) {
    return { error: '사업장명, 사업자등록번호 10자리와 지역을 확인해 주세요.' };
  }
  const extension = file instanceof File ? await uploadExtension(file, 'document') : null;
  if (!(file instanceof File) || !extension) return { error: '사업자등록증을 4MB 이하 PDF, JPG 또는 PNG로 첨부해 주세요.' };

  const current = await db.from('reage_business_applications').select('id').eq('user_id', user.id).in('status', ['pending', 'approved']).limit(1).maybeSingle();
  if (current.error) return { error: '신청 내역을 확인할 수 없습니다.' };
  if (current.data) return { error: '심사 중이거나 이미 승인된 신청이 있습니다.' };

  const document = `${user.id}/${crypto.randomUUID()}.${extension}`;
  const storage = db.storage.from('reage-business-documents');
  const upload = await storage.upload(document, file, { contentType: file.type, upsert: false });
  if (upload.error) return { error: '서류를 업로드할 수 없습니다. 잠시 후 다시 시도해 주세요.' };
  const result = await db.rpc('reage_submit_application', { shop, number, area, document });
  if (result.error) {
    // The storage policy permits cleanup only before the document is linked to a submission.
    await storage.remove([document]);
    if (result.error.code === '23505') redirect('/mypage/business');
    return { error: '사업자 인증 신청을 저장하지 못했습니다.' };
  }
  redirect('/mypage/business?submitted=1');
}
