import Link from 'next/link';
import { notFound } from 'next/navigation';
import { reviewLabels, reviewMembers, reviewStatus, type AdminDb } from './member-data';
import { ReviewForm } from './review-form';

const pageSize = 20;
const applicationId = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const date = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });
type Application = {
  id: string; user_id: string; business_name: string; business_number: string; region: string;
  created_at: string; status: string; review_note: string | null;
};
type Applicant = { full_name: string; login_id: string };

export async function BusinessReviews({ db, status, application, index }: {
  db: AdminDb; status: string; application?: string; index: number;
}) {
  const filter = reviewStatus(status);
  const listHref = `/admin/users?status=${filter}${index ? `&page=${index}` : ''}`;
  const query = db.from('reage_business_applications')
    .select('id, user_id, business_name, business_number, region, created_at, status, review_note', { count: 'exact' });
  if (application !== undefined && (typeof application !== 'string' || !applicationId.test(application))) notFound();
  const { data, count, error } = await (application
    ? query.eq('id', application)
    : query.eq('status', filter).order('created_at', { ascending: false }).order('id')
      .range(index * pageSize, (index + 1) * pageSize - 1));
  if (error) return <p role="alert" className="message error">신청 내역을 불러올 수 없습니다.</p>;

  const members = await reviewMembers(db, data.map(row => row.user_id));
  const byId = new Map(members.data?.map((member) => [member.user_id, member]));
  if (application) {
    const row = data[0];
    if (!row) notFound();
    return <>
      <div className="links"><Link href={listHref}>← 사용자 목록</Link></div>
      {members.error && <p className="message error" role="alert">신청자 정보를 불러오지 못했습니다.</p>}
      <ReviewDetails row={row} member={byId.get(row.user_id)} />
    </>;
  }

  return <>
    <nav className="ops-tabs ops-review-tabs" aria-label="심사 상태">{Object.entries(reviewLabels).map(([key, label]) =>
      <Link key={key} href={`/admin/users?status=${key}`} aria-current={filter === key ? 'page' : undefined}>{key === 'pending' ? '심사 대기' : label}</Link>)}</nav>
    <section className="panel stack">
      <div className="ops-list-heading">
        <h2>사용자 목록</h2>
        <p>사업자 승인 상태 <span className="ops-status" data-tone={filter === 'pending' ? 'warning' : undefined}>{reviewLabels[filter]}</span></p>
        <a className="button secondary" href={`/admin/users/export?status=${filter}`}>엑셀 다운로드</a>
      </div>
      {members.error && <p className="message error" role="alert">신청자 정보를 불러오지 못했습니다.</p>}
      {data.length === 0 ? <p className="ops-list-empty">이 상태의 신청이 없습니다.</p> : (
        <div className="table-wrapper ops-mobile-only">
          <table aria-label="사업자 승인 상태별 사용자 목록">
            <thead><tr><th scope="col">이름</th><th scope="col">아이디</th><th scope="col">신청일</th></tr></thead>
            <tbody>
              {data.map(row => {
                const member = byId.get(row.user_id);
                return <tr key={row.id}>
                  <td><Link href={`${listHref}&application=${row.id}`}>{member?.full_name ?? row.business_name}</Link></td>
                  <td>{member?.login_id ?? '—'}</td>
                  <td>{date.format(new Date(row.created_at))}</td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
    <div className="ops-desktop-only">
      {data.map(row => <ReviewDetails key={row.id} row={row} member={byId.get(row.user_id)} />)}
    </div>
    <div className="links ops-pagination">
      {index > 0 && <Link href={`?status=${filter}&page=${index - 1}`}>이전 목록</Link>}
      {(count ?? 0) > (index + 1) * pageSize && <Link href={`?status=${filter}&page=${index + 1}`}>다음 목록</Link>}
    </div>
  </>;
}

function ReviewDetails({ row, member }: { row: Application; member?: Applicant }) {
  return <article className="panel stack">
    <div>
      <h2>{row.business_name}</h2>
      <p>{row.business_number} · {row.region} · 신청일 {new Date(row.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>
      {member && <p>신청자 {member.full_name} ({member.login_id})</p>}
      {row.review_note && <p className="details">{row.review_note}</p>}
      <a href={`/admin/users/documents/${row.id}`}>사업자등록증 다운로드</a>
    </div>
    {row.status === 'pending' && <ReviewForm id={row.id} />}
  </article>;
}
