import { StoreFrame } from '@/app/ui';
import { requireUser } from '@/lib/supabase';
import { BusinessForm } from './business-form';

export const metadata = { title: '사업자 인증' };

export default async function BusinessPage({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const { db, user } = await requireUser('/mypage/business');
  const [{ data: application, error }, { submitted }] = await Promise.all([
    db.from('reage_business_applications').select('business_name, business_number, region, status, review_note')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    searchParams,
  ]);
  return <StoreFrame title="사업자 인증" narrow intro="심사에서 승인되면 전문가몰을 이용할 수 있습니다.">
    {error ? <p className="message error" role="alert">사업자 인증 현황을 불러올 수 없습니다.</p>
      : <>
        {submitted === '1' && application?.status === 'pending' && <p className="message success" role="status">사업자 인증 신청이 접수되었습니다.</p>}
        {application && <section className="panel">
          <h2>{application.status === 'approved' ? '승인 완료' : application.status === 'rejected' ? '반려' : '심사 대기'}</h2>
          <p>{application.business_name} · {application.region}</p>
          {application.review_note && <p className="details">{application.review_note}</p>}
          {application.status === 'approved' && <a className="button" href="/professional">전문가몰 입장</a>}
        </section>}
        {(!application || application.status === 'rejected') && <BusinessForm defaults={application ?? undefined} />}
      </>}
    <p><a href="/products">일반몰 둘러보기</a></p>
  </StoreFrame>;
}
