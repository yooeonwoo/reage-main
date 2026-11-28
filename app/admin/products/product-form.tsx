'use client';

import { useActionState, useState } from 'react';
import { Feedback } from '@/app/ui';
import type { FormState } from '@/lib/forms';
import type { Offer, Product } from '@/lib/catalog';
import { uploadProductImage } from './actions';

export function ProductForm({ item, offers, categories, save }: {
  item?: Product; offers: Offer[]; categories: string[];
  save: (state: FormState, form: FormData) => Promise<FormState>;
}) {
  const [state, action, saving] = useActionState(save, {});
  const [images, setImages] = useState(item?.images.join('\n') ?? '');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setUploadError('');
    if (images.split('\n').filter((line) => line.trim()).length >= 8) {
      setUploadError('이미지는 최대 8개까지 등록할 수 있습니다.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('4MB 이하 이미지를 선택해 주세요.');
      return;
    }
    setUploading(true);
    try {
      const data = new FormData();
      data.set('image', file);
      const result = await uploadProductImage(data);
      if (result.url) setImages((current) => [current.trimEnd(), result.url].filter(Boolean).join('\n'));
      else setUploadError(result.error ?? '이미지 업로드가 완료되지 않았습니다.');
    } catch {
      setUploadError('이미지 업로드가 완료되지 않았습니다.');
    } finally {
      setUploading(false);
    }
  }

  return <form action={action} className="stack">
    <section className="panel stack"><h2>기본 정보</h2>
      <div className="grid">
        <label>상품명<input name="name" maxLength={160} defaultValue={item?.name} required /></label>
        <label>상품 코드<input name="code" maxLength={60} defaultValue={item?.product_code} required /></label>
        <label>상품 주소<input name="slug" maxLength={90} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={item?.slug} readOnly={Boolean(item)} placeholder="예시 s1-cream" required /></label>
        <label>카테고리<input name="category" list="product-categories" maxLength={80} defaultValue={item?.category} required /></label>
        <datalist id="product-categories">{categories.map((category) => <option key={category} value={category} />)}</datalist>
        <label>공용 재고<input name="stock" type="number" min={0} max={2147483647} defaultValue={item?.stock ?? 0} required /></label>
        <label>판매 상태<select name="status" defaultValue={item?.status ?? 'draft'}><option value="draft">임시 저장</option><option value="active">판매 게시</option><option value="archived">판매 종료</option></select></label>
      </div>
      <label>짧은 소개<textarea name="summary" rows={2} maxLength={500} defaultValue={item?.summary} /></label>
      <label>상세 설명<textarea name="description" rows={8} maxLength={20000} defaultValue={item?.description} /></label>
    </section>
    <section className="panel stack"><h2>대표·상세 이미지</h2>
      <label>이미지 업로드<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || saving} onChange={(e) => void upload(e.currentTarget)} /></label>
      {uploading && <p role="status">이미지 업로드 중</p>}
      <Feedback error={uploadError} />
      <label>이미지 주소 (한 줄에 하나, 첫 번째가 대표 이미지)<textarea name="images" rows={4} value={images} onChange={(e) => setImages(e.target.value)} /></label>
    </section>
    <div className="grid">
      {(['general', 'professional'] as const).map((channel) => {
        const offer = offers.find((value) => value.channel === channel);
        return <fieldset className="panel stack" key={channel}><legend>{channel === 'general' ? '일반몰 판매 설정' : '전문가몰 판매 설정'}</legend>
          <label className="check"><input type="checkbox" name={`${channel}_visible`} defaultChecked={offer?.visible} />이 판매 채널에 노출</label>
          <label>정가 (원)<input name={`${channel}_price`} type="number" min={0} max={2147483647} defaultValue={offer?.price ?? 0} required /></label>
          <label>할인가 (원)<input name={`${channel}_sale`} type="number" min={0} max={2147483647} defaultValue={offer?.sale_price ?? ''} /></label>
          <div className="grid">
            <label>최소 구매 수량<input name={`${channel}_min`} type="number" min={1} max={999} defaultValue={offer?.min_quantity ?? 1} required /></label>
            <label>최대 구매 수량<input name={`${channel}_max`} type="number" min={1} max={999} defaultValue={offer?.max_quantity ?? 99} required /></label>
          </div>
        </fieldset>;
      })}
    </div>
    <Feedback {...state} />
    <div className="links"><button disabled={saving || uploading}>{saving ? '상품 저장 중' : '상품 저장'}</button><a href="/admin/products">목록으로</a></div>
  </form>;
}
