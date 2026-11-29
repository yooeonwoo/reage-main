import { requireAdmin } from '@/lib/supabase';

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { db } = await requireAdmin();
  const { q, page } = await searchParams;
  const search = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  let query = db.from('reage_members').select('user_id,login_id,full_name,member_type,agreed_at', { count: 'exact' })
    .order('agreed_at', { ascending: false }).order('user_id').range(index * 20, index * 20 + 19);
  if (search) query = query.ilike('full_name', `%${search.replace(/[\\%_]/g, '\\$&')}%`);
  const { data, count, error } = await query;
  const link = (pageIndex: number) => `?${new URLSearchParams({ q: search, page: String(pageIndex) })}`;
  return <><h1>고객 현황</h1><section className="panel stack">
    <form className="links"><label>이름<input name="q" defaultValue={search} /></label><button className="secondary">검색</button><a href="/admin/users">사업자 심사</a></form>
    {error ? <p className="message error" role="alert">고객 정보를 불러올 수 없습니다.</p>
      : !data.length ? <p>조회된 고객이 없습니다.</p>
      : <div className="table-wrapper"><table><thead><tr>
        {['이름','아이디','회원 유형','가입일'].map(label => <th scope="col" key={label}>{label}</th>)}
      </tr></thead><tbody>{data.map(row => <tr key={row.user_id}>
        <td>{row.full_name}</td><td>{row.login_id}</td><td>{row.member_type === 'business' ? '사업자' : '일반'}</td>
        <td>{new Date(row.agreed_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</td>
      </tr>)}</tbody></table></div>}
    <div className="links">{index > 0 && <a href={link(index - 1)}>이전 목록</a>}{(count ?? 0) > (index + 1) * 20 && <a href={link(index + 1)}>다음 목록</a>}</div>
  </section></>;
}
