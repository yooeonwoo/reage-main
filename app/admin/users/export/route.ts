import writeExcelFile from 'write-excel-file/node';
import { requireAdmin } from '@/lib/supabase';
import { memberApprovalLabel, memberApprovalStatuses, memberFilters, memberQuery, reviewLabels, reviewMembers, reviewStatus } from '../member-data';

const batchSize = 100;
const dateTime = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' });

export async function GET(request: Request) {
  const { db } = await requireAdmin();
  const params = new URL(request.url).searchParams;
  const status = params.has('status') ? reviewStatus(params.get('status')) : null;
  const filters = memberFilters({ q: params.get('q'), field: params.get('field'), type: params.get('type') });
  const rows: string[][] = status
    ? [['이름', '아이디', '사업자 승인 상태', '신청일시']]
    : [['이름', '아이디', '회원 유형', '사업자 승인 상태', '가입일시']];

  try {
    for (let offset = 0; ; offset += batchSize) {
      if (status) {
        const reviews = await db.from('reage_business_applications').select('user_id,business_name,created_at')
          .eq('status', status).order('created_at', { ascending: false }).order('id').range(offset, offset + batchSize - 1);
        if (reviews.error) throw reviews.error;
        const members = await reviewMembers(db, reviews.data.map(row => row.user_id));
        if (members.error) throw members.error;
        const byId = new Map(members.data?.map(member => [member.user_id, member]));
        for (const review of reviews.data) {
          const member = byId.get(review.user_id);
          rows.push([member?.full_name ?? review.business_name, member?.login_id ?? '', reviewLabels[status], dateTime.format(new Date(review.created_at))]);
        }
        if (reviews.data.length < batchSize) break;
      } else {
        const members = await memberQuery(db, filters).range(offset, offset + batchSize - 1);
        if (members.error) throw members.error;
        const { statuses, error } = await memberApprovalStatuses(db, members.data.map(member => member.user_id));
        if (error) throw error;
        for (const member of members.data) {
          rows.push([member.full_name, member.login_id, member.member_type === 'business' ? '사업자 회원' : '일반 회원',
            memberApprovalLabel(statuses.get(member.user_id)), dateTime.format(new Date(member.agreed_at))]);
        }
        if (members.data.length < batchSize) break;
      }
    }

    const file = await writeExcelFile(rows).toBuffer();
    const filename = `사용자목록_${new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })}.xlsx`;
    return new Response(new Uint8Array(file), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return new Response('사용자 목록을 다운로드할 수 없습니다.', { status: 500, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
