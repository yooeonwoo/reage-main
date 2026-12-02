import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase';
import { AdminIcon } from '../icons';

const recentLimit = 10;
const newMemberDays = 30;
const dateTime = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' });
const recentFields = 'user_id,login_id,full_name,agreed_at';

type RecentMember = { user_id: string; login_id: string; full_name: string; agreed_at: string };

export default async function AdminCustomers() {
  const { db } = await requireAdmin();
  const newMemberCutoff = new Date(Date.now() - newMemberDays * 24 * 60 * 60 * 1000).toISOString();
  const countMembers = () => db.from('reage_members').select('user_id', { count: 'exact', head: true });
  const recentMembers = (type: 'general' | 'business') => db.from('reage_members').select(recentFields)
    .eq('member_type', type).order('agreed_at', { ascending: false }).order('user_id').limit(recentLimit);
  const [total, recent, activity, pending, recentBusiness, recentGeneral] = await Promise.all([
    countMembers(),
    countMembers().gte('agreed_at', newMemberCutoff),
    db.rpc('reage_customer_activity_counts').single<{ visited: number; withdrawn: number }>(),
    db.from('reage_business_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    recentMembers('business'),
    recentMembers('general'),
  ]);
  const metrics = [
    { title: '신규 회원', mobileTitle: '신규회원', count: recent.count, unit: '명', description: `최근 ${newMemberDays}일 가입`, icon: 'customers' },
    { title: '방문회원', count: activity.data?.visited ?? null, unit: '명', description: '로그인 이력이 있는 회원', icon: 'customers' },
    { title: '탈퇴회원', desktopOnly: true, count: activity.data?.withdrawn ?? null, unit: '명', description: '탈퇴 상태가 기록된 회원', icon: 'user-x' },
    { title: '사업자 승인 검토대기', mobileTitle: '승인검토대기', count: pending.count, unit: '명', description: '검토할 사업자 인증 신청', icon: 'notices', href: '/admin/users?status=pending' },
    { title: '전체 회원', mobileTitle: 'TOTAL', count: total.count, unit: '명', description: '등록된 레아쥬 회원', icon: 'users', href: '/admin/users' },
  ] as const;
  const hasCountError = [total, recent, activity, pending].some(result => result.error);

  return (
    <>
      <div className="ops-title">
        <div>
          <h1>고객 대시보드</h1>
          <p>신규 가입, 방문, <span className="ops-desktop-only">탈퇴, </span>사업자 승인 대기 현황을 확인합니다.</p>
        </div>
        <Link className="button secondary" href="/admin/users">사용자 관리로 이동 <span aria-hidden="true">→</span></Link>
      </div>
      {hasCountError && <p className="message error" role="alert">일부 회원 지표를 불러오지 못했습니다.</p>}
      <section className="ops-member-metrics" aria-label="고객 현황">
        {metrics.map(metric => {
          const className = 'desktopOnly' in metric ? 'ops-member-metric ops-desktop-only' : 'ops-member-metric';
          const contents = (
            <>
              <span className="ops-member-metric-label">
                {'mobileTitle' in metric ? <>
                  <span className="ops-desktop-only">{metric.title}</span>
                  <span className="ops-mobile-only">{metric.mobileTitle}</span>
                </> : metric.title}
              </span>
              <strong>{metric.count?.toLocaleString('ko-KR') ?? '—'} {metric.count !== null && <small>{metric.unit}</small>}</strong>
              <span className="ops-member-metric-description">{metric.description}</span>
              <span className="ops-card-icon"><AdminIcon name={metric.icon} /></span>
            </>
          );
          return 'href' in metric
            ? <Link key={metric.title} className={className} href={metric.href}>{contents}</Link>
            : <div key={metric.title} className={className}>{contents}</div>;
        })}
      </section>
      <RecentMembers title="최근 가입 사업자 회원" members={recentBusiness.data} />
      <RecentMembers title="최근 가입 일반 회원" members={recentGeneral.data} />
    </>
  );
}

function RecentMembers({ title, members }: { title: string; members: RecentMember[] | null }) {
  return (
    <section className="panel stack">
      <div className="ops-list-heading">
        <h2>{title}</h2>
        {members && <span className="ops-status">{members.length}명 표시</span>}
      </div>
      {members === null ? <p className="message error" role="alert">최근 가입 회원을 불러오지 못했습니다.</p>
        : members.length === 0 ? <p className="ops-list-empty">표시할 회원이 없습니다.</p>
        : <div className="table-wrapper">
          <table aria-label={title}>
            <thead><tr>{['가입일시', '아이디', '이름'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>
              {members.map(member => (
                <tr key={member.user_id}>
                  <td>{dateTime.format(new Date(member.agreed_at))}</td>
                  <td>{member.login_id}</td>
                  <td>{member.full_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
    </section>
  );
}
