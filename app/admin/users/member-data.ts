import type { requireAdmin } from '@/lib/supabase';

export type AdminDb = Awaited<ReturnType<typeof requireAdmin>>['db'];
export type MemberFilters = { q?: string | null; field?: string | null; type?: string | null };

export const reviewLabels = { pending: '검토대기', approved: '승인 완료', rejected: '반려' };

export function reviewStatus(status?: string | null) {
  return status === 'approved' || status === 'rejected' ? status : 'pending';
}

export function reviewMembers(db: AdminDb, userIds: string[]) {
  return userIds.length
    ? db.from('reage_members').select('user_id, login_id, full_name').in('user_id', [...new Set(userIds)])
    : { data: [], error: null };
}

export function memberFilters({ q, field, type }: MemberFilters) {
  return {
    search: typeof q === 'string' ? q.trim().slice(0, 80) : '',
    field: field === 'login_id' || field === 'all' ? field : 'full_name',
    type: type === 'general' || type === 'business' ? type : '',
  } as const;
}

export function memberQuery(db: AdminDb, { search, field, type }: ReturnType<typeof memberFilters>) {
  let query = db.from('reage_members').select('user_id,login_id,full_name,member_type,agreed_at', { count: 'exact' });
  if (search) {
    const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    if (field === 'all') {
      const quoted = `"${pattern.replace(/["\\]/g, '\\$&')}"`;
      query = query.or(`full_name.ilike.${quoted},login_id.ilike.${quoted}`);
    } else {
      query = query.ilike(field, pattern);
    }
  }
  if (type) query = query.eq('member_type', type);
  return query.order('agreed_at', { ascending: false }).order('user_id');
}

export async function memberApprovalStatuses(db: AdminDb, userIds: string[]) {
  const { data, error } = userIds.length
    ? await db.from('reage_business_applications').select('user_id,status')
      .in('user_id', userIds).in('status', ['pending', 'approved'])
    : { data: [], error: null };
  return { statuses: new Map(data?.map(row => [row.user_id, row.status])), error };
}

export function memberApprovalLabel(status: string | undefined) {
  return status === 'approved' ? reviewLabels.approved : status === 'pending' ? reviewLabels.pending : '미승인';
}
