import { requireAdmin } from '@/lib/supabase';
import { ReviewForm } from './review-form';

const labels = { pending: '심사 대기', approved: '승인 완료', rejected: '반려' };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { db } = await requireAdmin();
  const { status, page } = await searchParams;
  const filter = status === 'approved' || status === 'rejected' ? status : 'pending';
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  const { data, count, error } = await db.from('reage_business_applications')
    .select('id, user_id, business_name, business_number, region, created_at, reviewed_at, review_note', { count: 'exact' })
    .eq('status', filter).order('created_at', { ascending: false }).order('id').range(index * 20, index * 20 + 19);
  const memberIds = [...new Set(data?.map((row) => row.user_id))];
  const members = memberIds.length
    ? await db.from('reage_members').select('user_id, login_id, full_name').in('user_id', memberIds)
    : { data: [] };
  const byId = new Map(members.data?.map((member) => [member.user_id, member]));
  return <>
    <h1>회원·사업자 인증</h1>
    <nav className="links" aria-label="심사 상태">{Object.entries(labels).map(([key, label]) =>
      <a key={key} href={`/admin/users?status=${key}`} aria-current={filter === key ? 'page' : undefined}>{label}</a>)}</nav>
    {error ? <p role="alert" className="message error">신청 내역을 불러올 수 없습니다.</p>
      : !data?.length ? <p className="panel">이 상태의 신청이 없습니다.</p>
      : data.map((row) => {
        const member = byId.get(row.user_id);
        return <article className="panel stack" key={row.id}>
          <div>
            <h2>{row.business_name}</h2>
            <p>{row.business_number} · {row.region} · 신청일 {new Date(row.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>
            {member && <p>신청자 {member.full_name} ({member.login_id})</p>}
            {row.review_note && <p className="details">{row.review_note}</p>}
            <a href={`/admin/users/documents/${row.id}`}>사업자등록증 다운로드</a>
          </div>
          {filter === 'pending' && <ReviewForm id={row.id} />}
        </article>;
      })}
    <div className="links">
      {index > 0 && <a href={`?status=${filter}&page=${index - 1}`}>이전 목록</a>}
      {(count ?? 0) > (index + 1) * 20 && <a href={`?status=${filter}&page=${index + 1}`}>다음 목록</a>}
    </div>
  </>;
}
