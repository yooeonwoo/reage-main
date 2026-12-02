'use client';

import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { Feedback } from '@/app/ui';
import { instructorImagePath } from '@/lib/instructors';
import { saveInstructor } from './actions';

export type InstructorContent = {
  id: string;
  title: string;
  summary: string;
  body: string;
  image_url: string | null;
  link_url: string | null;
  display_order: number;
  published: boolean;
};

export function InstructorForm({ id, instructor }: { id: string; instructor?: InstructorContent }) {
  const [state, submit, saving] = useActionState(saveInstructor.bind(null, id, !instructor), {});
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [fileError, setFileError] = useState('');
  const savedPhoto = instructor?.image_url ? instructorImagePath(id, instructor.image_url) : '';
  const photo = preview || (!removePhoto && savedPhoto);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <form className="ops-instructor-form stack" onSubmit={event => {
      event.preventDefault();
      if (saving || fileError) return;
      const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
      startTransition(() => submit(data));
    }}>
      <div className="grid">
        <label>강사 이름<input name="title" defaultValue={instructor?.title} maxLength={160} required /></label>
        <label>한 줄 소개<input name="summary" defaultValue={instructor?.summary} maxLength={500} placeholder="소속, 활동 지역 또는 전문 분야" /></label>
      </div>
      <label>상세 소개·경력 및 자격<textarea name="body" rows={6} maxLength={20000} defaultValue={instructor?.body} /></label>
      <fieldset className="stack">
        <legend>프로필 사진</legend>
        {photo && <img className="ops-instructor-photo" src={photo} alt="프로필 사진 미리보기" />}
        <label>이미지 첨부
          <input ref={fileInput} name="image" type="file" accept="image/jpeg,image/png,image/webp"
            disabled={saving} aria-describedby={`instructor-file-${id}`} onChange={event => {
              const file = event.currentTarget.files?.[0];
              setPreview('');
              setFileError('');
              if (!file) return;
              if (file.size > 4 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                event.currentTarget.value = '';
                setFileError('4MB 이하의 JPG, PNG, WebP 파일만 첨부할 수 있습니다.');
                return;
              }
              setRemovePhoto(false);
              setPreview(URL.createObjectURL(file));
            }} />
        </label>
        <small id={`instructor-file-${id}`} className="muted">JPG, PNG, WebP 최대 4MB</small>
        <Feedback error={fileError} />
        {(preview || fileError || savedPhoto) && <div>
          <button className="secondary" type="button" disabled={saving} onClick={() => {
            if (preview || fileError) {
              if (fileInput.current) fileInput.current.value = '';
              setPreview('');
            } else {
              setRemovePhoto(!removePhoto);
            }
            setFileError('');
          }}>
            {preview || fileError ? '첨부 취소' : removePhoto ? '기존 사진 유지' : '기존 사진 제거'}
          </button>
        </div>}
        {removePhoto && <input type="hidden" name="remove_image" value="1" />}
      </fieldset>
      <div className="grid">
        <label>관련 링크<input name="link" type="url" defaultValue={instructor?.link_url ?? ''} maxLength={1500} placeholder="https://" /></label>
        <label>노출 순서<input name="order" type="number" min={0} max={999999999} defaultValue={instructor?.display_order ?? 0} required /></label>
      </div>
      <Feedback {...state} />
      <div className="links">
        <button className="secondary" name="visibility" value="draft" disabled={saving || Boolean(fileError)}>{instructor?.published ? '비공개로 저장' : '임시저장'}</button>
        <button name="visibility" value="public" disabled={saving || Boolean(fileError)}>{saving ? '저장 중' : instructor?.published ? '공개 상태로 저장' : '홈페이지에 게시'}</button>
      </div>
    </form>
  );
}
