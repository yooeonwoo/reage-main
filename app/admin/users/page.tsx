import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase';
import { AdminIcon } from '../icons';
import { UserMenu } from './user-menu';
import { BusinessReviews } from './business-reviews';
import { memberApprovalLabel, memberApprovalStatuses, memberFilters, memberQuery, type AdminDb, type MemberFilters } from './member-data';

const pageSize = 20;
const dateTime = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' });
export default async function AdminUsersPage({ searchParams }: {
  searchParams: Promise<MemberFilters & { status?: string; page?: string; application?: string }>;
}) {
  const [{ db }, { status, page, application, ...filters }] = await Promise.all([requireAdmin(), searchParams]);
  const showReviews = typeof status === 'string';
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));

  return (
    <>
      <div className="ops-title">
        <div><h1>사용자 관리</h1><p>회원 정보를 조회하고 전문가몰 이용 신청을 심사합니다.</p></div>
      </div>
      <nav className="ops-tabs ops-desktop-only" aria-label="사용자 관리 메뉴">
        <Link href="/admin/users" aria-current={showReviews ? undefined : 'page'}>사용자 목록</Link>
        <Link href="/admin/users?status=pending" aria-current={showReviews ? 'page' : undefined}>사업자 심사</Link>
      </nav>
      <UserMenu showReviews={showReviews} />
      {showReviews ? <BusinessReviews db={db} status={status} application={application} index={index} />
        : <MemberList db={db} filters={filters} index={index} />}
    </>
  );
}

async function MemberList({ db, filters, index }: { db: AdminDb; filters: MemberFilters; index: number }) {
  const parsedFilters = memberFilters(filters);
  const { search, field, type } = parsedFilters;
  const offset = index * pageSize;
  const { data, count, error } = await memberQuery(db, parsedFilters).range(offset, offset + pageSize - 1);
  const { statuses, error: approvalError } = await memberApprovalStatuses(db, data?.map(member => member.user_id) ?? []);
  const query = { q: search, field, type };
  const pageLink = (page: number) => `?${new URLSearchParams({ ...query, page: String(page) })}`;

  return (
    <>
      <section className="panel stack ops-user-filters">
        <h2>사용자 검색</h2>
        <form className="ops-filters" action="/admin/users">
          <label>검색 기준
            <select name="field" defaultValue={field}>
              {field === 'all' && <option value="all">이름 또는 아이디</option>}
              <option value="full_name">이름</option>
              <option value="login_id">아이디</option>
            </select>
          </label>
          <label>검색어<input type="search" name="q" maxLength={80} defaultValue={search} placeholder="이름 또는 아이디 검색" /></label>
          <label>회원 유형
            <select name="type" defaultValue={type}>
              <option value="">전체</option>
              <option value="general">일반 회원</option>
              <option value="business">사업자 회원</option>
            </select>
          </label>
          <button>검색</button>
          {(search || type || field !== 'full_name') && <Link className="button secondary" href="/admin/users">초기화</Link>}
        </form>
      </section>
      <form className="ops-mobile-only ops-mobile-user-search" action="/admin/users" role="search" aria-label="사용자 검색">
        <input type="hidden" name="field" value="all" />
        <label htmlFor="mobile-member-search">검색어</label>
        <div>
          <input id="mobile-member-search" type="search" name="q" maxLength={80} defaultValue={search}
            placeholder="이름 또는 아이디 검색" enterKeyHint="search" />
          <button className="ops-icon-button" type="submit" aria-label="검색">
            <AdminIcon name="search" />
          </button>
        </div>
      </form>
      <section className="panel stack">
        <div className="ops-list-heading">
          <h2>사용자 목록</h2>
          {count !== null && <p>검색 결과 {count.toLocaleString('ko-KR')}명</p>}
          <a className="button secondary" href={`/admin/users/export?${new URLSearchParams(query)}`}>엑셀 다운로드</a>
        </div>
        {approvalError && <p className="message error" role="alert">사업자 승인 상태를 불러오지 못했습니다.</p>}
        {error ? <p className="message error" role="alert">사용자 목록을 불러오지 못했습니다.</p>
          : data.length === 0 ? <p className="ops-list-empty">표시할 사용자가 없습니다.</p>
          : <div className="table-wrapper">
            <table aria-label="사용자 목록">
              <thead><tr>{['이름', '아이디', '회원 유형', '전문가몰 승인 상태', '가입일시'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>
                {data.map(member => {
                  const status = statuses.get(member.user_id);
                  return (
                    <tr key={member.user_id}>
                      <td>{member.full_name}</td>
                      <td>{member.login_id}</td>
                      <td>{member.member_type === 'business' ? '사업자 회원' : '일반 회원'}</td>
                      <td>{approvalError ? '—'
                        : <span className="ops-status" data-tone={status === 'approved' ? 'success' : status === 'pending' ? 'warning' : undefined}>{memberApprovalLabel(status)}</span>}</td>
                      <td>{dateTime.format(new Date(member.agreed_at))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>}
        <div className="links ops-pagination">
          {index > 0 && <Link href={pageLink(index - 1)}>이전 목록</Link>}
          {(count ?? 0) > offset + pageSize && <Link href={pageLink(index + 1)}>다음 목록</Link>}
        </div>
      </section>
    </>
  );
}
