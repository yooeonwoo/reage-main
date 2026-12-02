import Link from 'next/link';
import { instructorKind } from '@/lib/instructors';
import { requireAdmin } from '@/lib/supabase';
import { InstructorForm } from './instructor-form';

const pageSize = 20;

export default async function AdminInstructors({ searchParams }: { searchParams: Promise<{ page?: string; saved?: string }> }) {
  const [{ db }, { page, saved }] = await Promise.all([requireAdmin(), searchParams]);
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  const offset = index * pageSize;
  const { data, count, error } = await db.from('reage_admin_content')
    .select('id,title,summary,body,image_url,link_url,display_order,published', { count: 'exact' })
    .eq('kind', instructorKind).order('display_order').order('created_at', { ascending: false }).order('id')
    .range(offset, offset + pageSize - 1);

  return (
    <>
      <div className="ops-title">
        <div><h1>인증강사 관리</h1><p>공식 강사진의 프로필과 공개 순서를 관리합니다.</p></div>
        <Link className="button secondary" href="/instructor.html">공개 페이지 보기</Link>
      </div>
      {(saved === 'public' || saved === 'draft') && <p role="status" className="message success">{saved === 'public' ? '홈페이지에 게시했습니다.' : '비공개로 저장했습니다.'}</p>}
      <details className="panel" open={!data?.length}>
        <summary>새 인증강사 등록</summary>
        <InstructorForm id={crypto.randomUUID()} />
      </details>
      {error ? <p role="alert" className="message error">인증강사 목록을 불러오지 못했습니다.</p>
        : !data.length ? <div className="panel"><p className="ops-list-empty">등록된 인증강사가 없습니다.</p></div>
        : <section aria-label="등록된 인증강사">
          {data.map(instructor => (
            <details className="panel" key={instructor.id}>
              <summary>{instructor.title} · {instructor.published ? '공개' : '비공개'}</summary>
              {instructor.published && <p><Link href={`/instructor-detail.html?id=${instructor.id}`}>게시된 프로필 보기</Link></p>}
              <InstructorForm id={instructor.id} instructor={instructor} />
            </details>
          ))}
        </section>}
      <div className="links ops-pagination">
        {index > 0 && <Link href={`?page=${index - 1}`}>이전 목록</Link>}
        {(count ?? 0) > offset + pageSize && <Link href={`?page=${index + 1}`}>다음 목록</Link>}
      </div>
    </>
  );
}
