'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { field, type FormState } from '@/lib/forms';
import { instructorIdPattern, instructorImageBucket, instructorKind } from '@/lib/instructors';
import { requireAdmin } from '@/lib/supabase';
import { isPublicImageUrl, uploadExtension } from '@/lib/uploads';

export async function saveInstructor(id: string, creating: boolean, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const title = field(form, 'title');
  const summary = field(form, 'summary');
  const body = field(form, 'body');
  const link = field(form, 'link');
  const order = field(form, 'order');
  if (!instructorIdPattern.test(id) || !title || title.length > 160 || summary.length > 500 ||
      body.length > 20000 || link.length > 1500 || (link && !isPublicImageUrl(link)) || !/^\d{1,9}$/.test(order)) {
    return { error: '강사 이름, 소개, 링크 또는 노출 순서를 확인해 주세요.' };
  }

  const selectedFile = form.get('image');
  const file = selectedFile instanceof File && selectedFile.size ? selectedFile : null;
  const extension = file ? await uploadExtension(file, 'image') : null;
  if (file && !extension) return { error: '4MB 이하의 JPG, PNG, WebP 파일만 첨부할 수 있습니다.' };

  const replaceImage = Boolean(file) || form.has('remove_image');
  let previousImage: string | null = null;
  if (!creating && replaceImage) {
    const { data, error } = await db.from('reage_admin_content').select('image_url')
      .eq('id', id).eq('kind', instructorKind).maybeSingle();
    if (error || !data) return { error: '수정할 강사 정보를 불러오지 못했습니다.' };
    previousImage = data.image_url;
  }

  const storage = db.storage.from(instructorImageBucket);
  let newImage: string | null = null;
  if (file && extension) {
    newImage = `${id}/${crypto.randomUUID()}.${extension}`;
    const { error } = await storage.upload(newImage, file, { contentType: file.type, upsert: false });
    if (error) return { error: '프로필 사진을 업로드할 수 없습니다.' };
  }

  const values = {
    title, summary, body, link_url: link || null,
    display_order: Number(order), published: form.get('visibility') === 'public',
    ...(replaceImage ? { image_url: newImage } : {}),
  };
  let request = creating
    ? db.from('reage_admin_content').insert({ id, kind: instructorKind, ...values })
    : db.from('reage_admin_content').update(values).eq('id', id).eq('kind', instructorKind);
  if (!creating && replaceImage) {
    request = previousImage ? request.eq('image_url', previousImage) : request.is('image_url', null);
  }
  const { data, error } = await request.select('id').maybeSingle();
  if (error || !data) {
    // Check the row before discarding an upload in case the write reached the database.
    if (newImage) {
      const saved = await db.from('reage_admin_content').select('image_url')
        .eq('id', id).eq('kind', instructorKind).maybeSingle();
      if (!saved.error && saved.data?.image_url !== newImage) await storage.remove([newImage]);
    }
    if (creating && error?.code === '23505') return { error: '이미 등록된 항목입니다. 목록을 새로고침해 주세요.' };
    return { error: '강사 정보를 저장하지 못했습니다. 목록을 새로고침해 확인해 주세요.' };
  }

  if (previousImage) await storage.remove([previousImage]);
  revalidatePath('/admin/instructors');
  redirect(`/admin/instructors?saved=${values.published ? 'public' : 'draft'}`);
}
