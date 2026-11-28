import { logOut } from '@/app/auth-actions';
import { StoreFrame } from '@/app/ui';
import { requireUser } from '@/lib/supabase';

export const metadata = { title: '마이페이지' };

export default async function MemberPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { db, user } = await requireUser('/mypage');
  const [{ data: member }, { data: admin }, { notice }] = await Promise.all([
    db.from('reage_members').select('login_id, full_name').eq('user_id', user.id).maybeSingle(),
    db.rpc('is_reage_admin'),
    searchParams,
  ]);
  return <StoreFrame title="마이페이지" narrow>
    {notice === 'admin' && <p className="message error" role="alert">관리자 권한이 필요한 메뉴입니다.</p>}
    <section className="panel stack">
      <div><h2>{member?.full_name ? `${member.full_name} 님` : '계정'}</h2><p>{user.email}</p></div>
      <div className="links"><a href="/mypage/business">사업자 인증 신청·현황</a><a href="/orders">주문 내역</a>{admin === true && <a href="/admin">관리자</a>}</div>
      <form action={logOut}><button className="secondary">로그아웃</button></form>
    </section>
  </StoreFrame>;
}
