'use client';

import { useActionState } from 'react';
import { Feedback } from '@/app/ui';
import { contentModules, type ContentModule } from '../modules';
import { saveContent } from './actions';

export type ContentRow = {
  id: string; title: string; summary: string; body: string; image_url: string | null;
  link_url: string | null; display_order: number; published: boolean;
  gallery_images?: string[];
};

export function ContentForm({ module, item }: { module: ContentModule; item?: ContentRow }) {
  const [state, action, saving] = useActionState(saveContent.bind(null, module, item?.id ?? null), {});
  const labels = contentModules[module];
  return <form action={action} className="panel stack">
    <label>제목<input name="title" defaultValue={item?.title} maxLength={160} required /></label>
    <label>{labels.summary}<input name="summary" defaultValue={item?.summary} maxLength={500} /></label>
    <label>{labels.body}<textarea name="body" defaultValue={item?.body} rows={5} maxLength={20000} /></label>
    <div className="grid">
      <label>이미지 주소<input name="image" defaultValue={item?.image_url ?? ''} maxLength={1500} /></label>
      <label>연결 주소<input name="link" defaultValue={item?.link_url ?? ''} maxLength={1500} /></label>
      <label>노출 순서<input name="order" type="number" min={0} max={999999999} defaultValue={item?.display_order ?? 0} required /></label>
    </div>
    <label className="check"><input name="published" type="checkbox" defaultChecked={item?.published} />공개</label>
    <Feedback {...state} />
    <div><button disabled={saving}>{saving ? '저장 중' : '저장'}</button></div>
  </form>;
}
