'use client';

import { startTransition, useActionState, useRef, useState, type ReactNode } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style';
import Image from '@tiptap/extension-image';
import { Feedback } from '@/app/ui';
import { contentUrl, richContentPrefix, type EditorialKind } from '@/lib/public-content';
import { contentModules } from '../modules';
import { saveContent, uploadContentImage } from './actions';
import type { ContentRow } from './content-form';

const acceptImages = 'image/jpeg,image/png,image/webp';
const fontSizes = [12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48];
const textColors = [
  { label: '검정', value: '#231819' },
  { label: '레아쥬 버건디', value: '#6b0f1a' },
  { label: '빨강', value: '#b32739' },
  { label: '초록', value: '#247344' },
  { label: '파랑', value: '#2558a4' },
  { label: '회색', value: '#616166' },
];
const extensions = [
  StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false } }),
  TextStyle, Color, FontSize,
  Image.configure({
    resize: {
      enabled: true,
      directions: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      minWidth: 24,
      minHeight: 16,
      alwaysPreserveAspectRatio: true,
    },
  }),
];

type EditorialFormProps = { kind: EditorialKind; id: string; item?: ContentRow; bodyHtml?: string };

export function EditorialEntry({ label, initiallyOpen, children, ...form }: EditorialFormProps & {
  label: string; initiallyOpen?: boolean; children?: ReactNode;
}) {
  const [opened, setOpened] = useState(Boolean(initiallyOpen));
  return (
    <details className="panel" open={initiallyOpen} onToggle={event => {
      if (event.currentTarget.open) setOpened(true);
    }}>
      <summary>{label}</summary>
      {opened && <>{children}<EditorialForm {...form} /></>}
    </details>
  );
}

function EditorialForm({ kind, id, item, bodyHtml = '' }: EditorialFormProps) {
  const [state, save, saving] = useActionState(saveContent.bind(null, kind, item?.id ?? null), {});
  const [cover, setCover] = useState(item?.image_url ?? '');
  const [photos, setPhotos] = useState(item?.gallery_images ?? []);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const inlineFile = useRef<HTMLInputElement>(null);
  const info = contentModules[kind];
  const editor = useEditor({
    extensions,
    content: bodyHtml,
    immediatelyRender: false,
    editorProps: { attributes: { role: 'textbox', 'aria-label': info.body, 'aria-multiline': 'true' } },
  });
  const formatting = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold') ?? false,
      italic: editor?.isActive('italic') ?? false,
      underline: editor?.isActive('underline') ?? false,
      heading: editor?.isActive('heading', { level: 2 }) ?? false,
      list: editor?.isActive('bulletList') ?? false,
      fontSize: String(editor?.getAttributes('textStyle').fontSize ?? ''),
      color: String(editor?.getAttributes('textStyle').color ?? ''),
      previewHtml: preview ? editor?.getHTML() ?? '' : '',
    }),
  });
  const selectedColor = colorPickerValue(formatting?.color ?? '');
  const paletteValue = !formatting?.color ? '' : textColors.some(color => color.value === selectedColor) ? selectedColor : 'custom';

  function changeLink() {
    if (!editor) return;
    const existing = String(editor.getAttributes('link').href ?? '');
    const address = window.prompt('링크 주소를 입력하세요. 주소를 비우면 링크가 제거됩니다.', existing);
    if (address === null) return;
    if (!address.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else if (!contentUrl(address.trim())) {
      setUploadError('https://로 시작하는 링크 주소를 입력해 주세요.');
    } else {
      const href = address.trim();
      if (editor.state.selection.empty && !existing) {
        editor.chain().focus().setLink({ href }).insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
      } else {
        editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
      }
      setUploadError('');
    }
  }

  async function attach(input: HTMLInputElement, target: 'cover' | 'body' | 'gallery') {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    setUploadError('');
    if (target === 'gallery' && files.length + photos.length > 8) {
      setUploadError('추가 사진은 최대 8장까지 등록할 수 있습니다.');
      return;
    }
    setUploading(true);
    try {
      for (const file of files) {
        const data = new FormData();
        data.set('file', file);
        const result = await uploadContentImage(kind, id, data);
        if (!result.url) {
          setUploadError(result.error ?? '이미지를 첨부하지 못했습니다.');
          break;
        }
        const url = result.url;
        if (target === 'cover') setCover(url);
        if (target === 'gallery') setPhotos(current => [...current, url]);
        if (target === 'body') editor?.chain().focus().setImage({ src: url, alt: file.name }).run();
      }
    } catch {
      setUploadError('이미지를 첨부하지 못했습니다. 다시 선택해 주세요.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <form className="ops-editor-form stack" onSubmit={event => {
      event.preventDefault();
      if (uploading || saving || !editor) return;
      const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
      const body = editor.isEmpty ? '' : richContentPrefix + editor.getHTML();
      if (body.length > 20000) {
        setUploadError('본문이 너무 깁니다. 일부 내용이나 서식을 줄여 주세요.');
        return;
      }
      setUploadError('');
      data.set('body', body);
      startTransition(() => save(data));
    }}>
      <input type="hidden" name="draft_id" value={id} />
      <label>제목<input name="title" defaultValue={item?.title} maxLength={160} required /></label>
      <label>{kind === 'magazine' ? '부제목·요약' : info.summary}<input name="summary" defaultValue={item?.summary} maxLength={500} /></label>
      <fieldset className="stack">
        <legend>대표 이미지</legend>
        {contentUrl(cover) && <img className="ops-editor-thumbnail" src={cover} alt="대표 이미지 미리보기" />}
        <label>대표 이미지 첨부<input type="file" accept={acceptImages} disabled={uploading || saving} onChange={event => void attach(event.currentTarget, 'cover')} /></label>
        <label>이미지 주소<input name="image" value={cover} onChange={event => setCover(event.target.value)} maxLength={1500} placeholder="직접 첨부하거나 이미지 주소 입력" /></label>
        {cover && <div><button type="button" className="secondary" onClick={() => setCover('')} disabled={uploading || saving}>대표 이미지 제거</button></div>}
      </fieldset>
      <fieldset className="stack">
        <legend>{info.body}</legend>
        <div className="ops-editor-toolbar" role="group" aria-label="본문 서식">
          <label>글자 크기
            <select value={formatting?.fontSize ?? ''} disabled={!editor} onChange={event => {
              const command = editor?.chain().focus();
              if (event.target.value) command?.setFontSize(event.target.value).run();
              else command?.unsetFontSize().run();
            }}>
              <option value="">기본</option>
              {fontSizes.map(size => <option key={size} value={`${size}px`}>{size}px</option>)}
            </select>
          </label>
          <label>글자색
            <select value={paletteValue} disabled={!editor} onChange={event => {
              const command = editor?.chain().focus();
              if (event.target.value) command?.setColor(event.target.value).run();
              else command?.unsetColor().run();
            }}>
              <option value="">기본색</option>
              {textColors.map(color => <option key={color.value} value={color.value}>{color.label}</option>)}
              <option value="custom" disabled>사용자 지정</option>
            </select>
          </label>
          <label>사용자 지정 색
            <input type="color" value={selectedColor} disabled={!editor}
              onInput={event => editor?.chain().setColor(event.currentTarget.value).run()} />
          </label>
          <button type="button" className="secondary" disabled={!editor} aria-pressed={formatting?.bold ?? false} onClick={() => editor?.chain().focus().toggleBold().run()}>굵게</button>
          <button type="button" className="secondary" disabled={!editor} aria-pressed={formatting?.italic ?? false} onClick={() => editor?.chain().focus().toggleItalic().run()}>기울임</button>
          <button type="button" className="secondary" disabled={!editor} aria-pressed={formatting?.underline ?? false} onClick={() => editor?.chain().focus().toggleUnderline().run()}>밑줄</button>
          <button type="button" className="secondary" disabled={!editor} aria-pressed={formatting?.heading ?? false} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>소제목</button>
          <button type="button" className="secondary" disabled={!editor} aria-pressed={formatting?.list ?? false} onClick={() => editor?.chain().focus().toggleBulletList().run()}>목록</button>
          <button type="button" className="secondary" disabled={!editor} onClick={changeLink}>링크</button>
          <button type="button" className="secondary" disabled={!editor || uploading || saving} onClick={() => inlineFile.current?.click()}>본문 이미지 삽입</button>
          <button type="button" className="secondary" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? '미리보기 닫기' : '본문 미리보기'}</button>
        </div>
        <input ref={inlineFile} type="file" accept={acceptImages} hidden onChange={event => void attach(event.currentTarget, 'body')} />
        <EditorContent editor={editor} className="ops-rich-editor" />
        {preview && <div className="ops-editor-preview" aria-label="본문 미리보기"
          dangerouslySetInnerHTML={{ __html: editor?.isEmpty ? '<p>본문이 비어 있습니다.</p>' : formatting?.previewHtml ?? '' }} />}
      </fieldset>
      {kind === 'gallery' && <fieldset className="stack">
        <legend>추가 사진</legend>
        <label>갤러리 사진 첨부<input type="file" multiple accept={acceptImages} disabled={uploading || saving || photos.length >= 8} onChange={event => void attach(event.currentTarget, 'gallery')} /></label>
        {photos.length > 0 && <ul className="ops-editor-photos">{photos.map((url, index) => <li key={url}>
          <input type="hidden" name="gallery_image" value={url} />
          <img className="ops-editor-thumbnail" src={url} alt={`갤러리 사진 ${index + 1}`} />
          <button type="button" className="secondary" disabled={uploading || saving} onClick={() => setPhotos(current => current.filter(photo => photo !== url))}>사진 {index + 1} 제거</button>
        </li>)}</ul>}
      </fieldset>}
      <div className="grid">
        <label>연결 주소<input name="link" defaultValue={item?.link_url ?? ''} maxLength={1500} /></label>
        <label>노출 순서<input name="order" type="number" min={0} max={999999999} defaultValue={item?.display_order ?? 0} required /></label>
      </div>
      <small className="muted">이미지 한 장당 JPG, PNG, WebP 최대 4MB</small>
      {uploading && <p role="status" className="message">이미지를 첨부하는 중입니다.</p>}
      <Feedback error={uploadError || state.error} />
      <div className="links">
        <button className="secondary" name="visibility" value="draft" disabled={!editor || saving || uploading}>{item?.published ? '비공개로 저장' : '임시저장'}</button>
        <button name="visibility" value="public" disabled={!editor || saving || uploading}>{saving ? '저장 중' : item?.published ? '공개 상태로 저장' : '홈페이지에 게시'}</button>
      </div>
    </form>
  );
}

function colorPickerValue(color: string) {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  if (/^#[0-9a-f]{3}$/i.test(color)) return '#' + [...color.slice(1)].map(part => part.repeat(2)).join('');
  const rgb = color.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/i);
  return rgb ? '#' + rgb.slice(1).map(part => Number(part).toString(16).padStart(2, '0')).join('') : '#231819';
}
