import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase';
import { contentModules, isContentModule } from '../modules';
import { ContentForm } from './content-form';
import { EditorialEntry } from './editorial-form';
import { editorialPaths, isEditorialKind } from '@/lib/public-content';
import { renderContentBody } from '@/lib/render-content-body';

export default async function AdminContent({ params, searchParams }: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ page?: string; saved?: string }>;
}) {
  const [{ module }, { page, saved }] = await Promise.all([params, searchParams]);
  if (!isContentModule(module)) notFound();
  const { db } = await requireAdmin();
  const editor = isEditorialKind(module);
  const draftId = editor ? crypto.randomUUID() : '';
  const start = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0)) * 20;
  const { data, error, count } = await db.from('reage_admin_content')
    .select('id,title,summary,body,image_url,link_url,display_order,published,gallery_images', { count: 'exact' }).eq('kind', module)
    .order('display_order').order('created_at', { ascending: false }).order('id').range(start, start + 19);
  return <>
    <div className="ops-title"><h1>{contentModules[module].label}</h1><a className="button secondary" href={editor ? editorialPaths[module] : `/updates/${module}`}>공개 페이지 보기</a></div>
    {(saved === 'public' || saved === 'draft') && <p role="status" className="message success">{saved === 'public' ? '홈페이지에 게시했습니다.' : '비공개로 저장했습니다.'}</p>}
    {editor ? <EditorialEntry key={draftId} label="새 글 작성" kind={module} id={draftId} initiallyOpen={!data?.length} />
      : <details className="panel"><summary>새 항목 등록</summary><ContentForm module={module} /></details>}
    {error ? <p className="message error" role="alert">목록을 불러올 수 없습니다.</p>
      : data.length ? data.map(item => {
        const label = `${item.title} · ${item.published ? '공개' : '비공개'}`;
        return editor ? <EditorialEntry key={item.id} label={label} kind={module} id={item.id} item={item} bodyHtml={renderContentBody(item.body)}>
          {item.published && module !== 'notices' && <p><a href={`/${module}-detail.html?id=${item.id}`}>게시된 글 보기</a></p>}
        </EditorialEntry> : <details key={item.id} className="panel"><summary>{label}</summary><ContentForm module={module} item={item} /></details>;
      }) : <p className="panel">등록된 항목이 없습니다.</p>}
    <div className="links">
      {start > 0 && <a href={`?page=${start / 20 - 1}`}>이전 목록</a>}
      {(count ?? 0) > start + 20 && <a href={`?page=${start / 20 + 1}`}>다음 목록</a>}
    </div>
  </>;
}
