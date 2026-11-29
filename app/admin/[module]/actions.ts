'use server';

import { revalidatePath } from 'next/cache';
import { field, type FormState } from '@/lib/forms';
import { requireAdmin } from '@/lib/supabase';
import { isPublicImageUrl } from '@/lib/uploads';
import { isContentModule } from '../modules';

export async function saveContent(module: string, id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  if (!isContentModule(module)) return { error: '콘텐츠 유형을 확인해 주세요.' };
  const title = field(form, 'title');
  const summary = field(form, 'summary');
  const body = field(form, 'body');
  const image_url = field(form, 'image') || null;
  const link_url = field(form, 'link') || null;
  const order = field(form, 'order');
  if (!title || title.length > 160 || summary.length > 500 || body.length > 20000 ||
      !/^\d{1,9}$/.test(order) || [image_url, link_url].some(url => url && (url.length > 1500 || !isPublicImageUrl(url)))) {
    return { error: '제목, 노출 순서 및 링크 주소를 확인해 주세요.' };
  }
  const values = { title, summary, body, image_url, link_url, display_order: Number(order), published: form.has('published') };
  const request = id ? db.from('reage_admin_content').update(values).eq('id', id).eq('kind', module)
    : db.from('reage_admin_content').insert({ kind: module, ...values });
  const { data, error } = await request.select('id').maybeSingle();
  if (error || !data) return { error: '콘텐츠를 저장할 수 없습니다.' };
  revalidatePath(`/admin/${module}`);
  revalidatePath(`/updates/${module}`);
  return { success: '저장했습니다.' };
}
