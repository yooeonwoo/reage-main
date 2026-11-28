'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { field, type FormState } from '@/lib/forms';
import { requireAdmin } from '@/lib/supabase';
import { isPublicImageUrl, uploadExtension } from '@/lib/uploads';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function number(form: FormData, key: string, min: number, max: number) {
  const value = field(form, key);
  const numeric = Number(value);
  return /^\d+$/.test(value) && Number.isInteger(numeric) && numeric >= min && numeric <= max ? numeric : null;
}

export async function uploadProductImage(form: FormData): Promise<FormState & { url?: string }> {
  const { db } = await requireAdmin();
  const file = form.get('image');
  const extension = file instanceof File ? await uploadExtension(file, 'image') : null;
  if (!(file instanceof File) || !extension) return { error: '4MB 이하 JPG, PNG, WebP 이미지를 선택해 주세요.' };
  const storage = db.storage.from('reage-product-images');
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: '이미지를 업로드할 수 없습니다.' };
  return { url: storage.getPublicUrl(path).data.publicUrl };
}

export async function saveProduct(original: string | null, _: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireAdmin();
  const slug = original ?? field(form, 'slug').toLowerCase();
  const product_code = field(form, 'code');
  const name = field(form, 'name');
  const category = field(form, 'category');
  const summary = field(form, 'summary');
  const description = field(form, 'description');
  const status = field(form, 'status');
  const images = [...new Set(field(form, 'images').split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
  const stock = number(form, 'stock', 0, 2147483647);
  if (!slugPattern.test(slug) || slug.length > 90 || !product_code || product_code.length > 60 || !name || name.length > 160 ||
      !category || category.length > 80 || summary.length > 500 || description.length > 20000 || stock === null ||
      !['active', 'draft', 'archived'].includes(status) || images.length > 8 || images.some((url) => url.length > 1500 || !isPublicImageUrl(url))) {
    return { error: '상품 기본 정보, 이미지 주소, 재고 및 상태를 확인해 주세요.' };
  }
  const offers = [];
  for (const channel of ['general', 'professional']) {
    const price = number(form, `${channel}_price`, 0, 2147483647);
    const saleInput = field(form, `${channel}_sale`);
    const sale_price = saleInput ? number(form, `${channel}_sale`, 0, price ?? 0) : null;
    const min_quantity = number(form, `${channel}_min`, 1, 999);
    const max_quantity = number(form, `${channel}_max`, min_quantity ?? 1, 999);
    const visible = form.has(`${channel}_visible`);
    if (price === null || (saleInput && sale_price === null) || min_quantity === null || max_quantity === null) {
      return { error: `${channel === 'general' ? '일반몰' : '전문가몰'} 가격과 구매 가능 수량을 확인해 주세요.` };
    }
    offers.push({ channel, price, sale_price, min_quantity, max_quantity, visible });
  }
  const result = await db.rpc('reage_save_product', {
    product: { slug, product_code, name, category, summary, description, status, images, stock },
    offers, creating: original === null,
  });
  if (result.error) {
    return { error: result.error.code === '23505' ? '이미 사용 중인 상품 주소 또는 상품 코드입니다.' : '상품을 저장할 수 없습니다.' };
  }
  revalidatePath('/products');
  revalidatePath(`/products/${slug}`);
  revalidatePath('/professional');
  revalidatePath(`/professional/products/${slug}`);
  redirect('/admin/products?saved=1');
}
