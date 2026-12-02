'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { field, type FormState } from '@/lib/forms';
import { requireAdmin } from '@/lib/supabase';
import { uploadExtension } from '@/lib/uploads';
import { contentIdPattern, contentImagePrefix, contentUrl, editorialBucket, isEditorialKind, richContentPrefix } from '@/lib/public-content';
import { sanitizeContentHtml } from '@/lib/render-content-body';
import { isContentModule } from '../modules';

export async function uploadContentImage(module: string, id: string, form: FormData): Promise<FormState & { url?: string }> {
  const { db } = await requireAdmin();
  if (!isEditorialKind(module) || !contentIdPattern.test(id)) return { error: '게시물을 확인해 주세요.' };
  const image = form.get('file');
  const extension = image instanceof File ? await uploadExtension(image, 'image') : null;
  if (!(image instanceof File) || !extension) return { error: '4MB 이하의 JPG, PNG, WebP 파일을 선택해 주세요.' };
  const filename = `${crypto.randomUUID()}.${extension}`;
  const { error } = await db.storage.from(editorialBucket).upload(`${id}/${filename}`, image, { contentType: image.type });
  return error ? { error: '이미지를 첨부하지 못했습니다.' } : { url: contentImagePrefix(id) + filename };
}

export async function saveContent(module: string, id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  if (!isContentModule(module)) return { error: '콘텐츠 유형을 확인해 주세요.' };
  const editorial = isEditorialKind(module);
  const postId = id ?? (editorial ? field(form, 'draft_id') : null);
  if (postId && !contentIdPattern.test(postId) || editorial && !postId) return { error: '게시물을 확인해 주세요.' };
  const title = field(form, 'title');
  const summary = field(form, 'summary');
  const rawBody = field(form, 'body').replace(/\r\n/g, '\n');
  if (rawBody.length > 20000) return { error: '본문이 너무 깁니다. 일부 내용이나 서식을 줄여 주세요.' };
  const body = editorial && rawBody.startsWith(richContentPrefix)
    ? richContentPrefix + sanitizeContentHtml(rawBody.slice(richContentPrefix.length))
    : rawBody;
  const image_url = field(form, 'image') || null;
  const link_url = field(form, 'link') || null;
  const order = field(form, 'order');
  const gallery = module === 'gallery' ? [...new Set(form.getAll('gallery_image').filter((url): url is string => typeof url === 'string'))] : [];
  if (!title || title.length > 160 || summary.length > 500 || body.length > 20000 ||
      !/^\d{1,9}$/.test(order) || gallery.length > 8 ||
      [image_url, link_url, ...gallery].some(url => url && (url.length > 1500 || !contentUrl(url)))) {
    return { error: '제목, 노출 순서 및 링크 주소를 확인해 주세요.' };
  }
  const values = {
    title, summary, body, image_url, link_url, display_order: Number(order),
    published: editorial ? form.get('visibility') === 'public' : form.has('published'),
    ...(module === 'gallery' ? { gallery_images: gallery } : {}),
  };
  const request = id ? db.from('reage_admin_content').update(values).eq('id', id).eq('kind', module)
    : db.from('reage_admin_content').insert({ ...(postId ? { id: postId } : {}), kind: module, ...values });
  const { data, error } = await request.select('id').maybeSingle();
  if (error || !data) return { error: '콘텐츠를 저장할 수 없습니다.' };
  revalidatePath(`/admin/${module}`);
  revalidatePath(`/updates/${module}`);
  if (editorial) redirect(`/admin/${module}?saved=${values.published ? 'public' : 'draft'}`);
  return { success: '저장했습니다.' };
}
