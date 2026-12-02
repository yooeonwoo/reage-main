import { notFound } from 'next/navigation';
import { StoreFrame } from '@/app/ui';
import { contentModules, isContentModule } from '@/app/admin/modules';
import { supabase } from '@/lib/supabase';
import { isPublicImageUrl } from '@/lib/uploads';
import { isEditorialKind } from '@/lib/public-content';
import { renderContentBody } from '@/lib/render-content-body';

export default async function UpdatesPage({ params, searchParams }: {
  params: Promise<{ kind: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ kind }, { page }] = await Promise.all([params, searchParams]);
  if (!isContentModule(kind)) notFound();
  const db = await supabase();
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  const result = await db?.from('reage_admin_content').select('id,title,summary,body,image_url,link_url', { count: 'exact' })
    .eq('published', true).eq('kind', kind).order('display_order').order('created_at', { ascending: false }).order('id').range(index * 20, index * 20 + 19);
  return <StoreFrame title={contentModules[kind].label}>
    {!result || result.error ? <p role="alert" className="message error">콘텐츠를 불러올 수 없습니다.</p>
      : result.data.length ? result.data.map(item => <article className="panel" key={item.id}>
        <h2>{item.title}</h2>
        {item.summary && <p className="muted">{item.summary}</p>}
        {item.image_url && isPublicImageUrl(item.image_url) && <img className="product-image" src={item.image_url} alt={item.title} loading="lazy" />}
        {item.body && (isEditorialKind(kind)
          ? <div className="details" dangerouslySetInnerHTML={{ __html: renderContentBody(item.body) }} />
          : <p className="details">{item.body}</p>)}
        {item.link_url && isPublicImageUrl(item.link_url) && <a href={item.link_url}>관련 페이지</a>}
      </article>) : <p className="panel">등록된 콘텐츠가 없습니다.</p>}
    <div className="links">
      {index > 0 && <a href={`?page=${index - 1}`}>이전 목록</a>}
      {(result?.count ?? 0) > (index + 1) * 20 && <a href={`?page=${index + 1}`}>다음 목록</a>}
    </div>
  </StoreFrame>;
}
