import { currency } from '@/lib/catalog';
import { requireAdmin } from '@/lib/supabase';
import { isOrderStatus, orderLabels } from './status';

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const { db } = await requireAdmin();
  const { q, status, page } = await searchParams;
  const search = typeof q === 'string' ? q.trim().slice(0, 80) : '';
  const filter = typeof status === 'string' && isOrderStatus(status) ? status : '';
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  let query = db.from('reage_orders').select('id,order_number,recipient,status,total,created_at,payment_mode', { count: 'exact' })
    .order('created_at', { ascending: false }).order('id').range(index * 20, index * 20 + 19);
  if (search) query = query.ilike('order_number', `%${search.replace(/[\\%_]/g, '\\$&')}%`);
  if (filter) query = query.eq('status', filter);
  const { data, count, error } = await query;
  const link = (pageIndex: number) => `?${new URLSearchParams({ q: search, status: filter, page: String(pageIndex) })}`;
  return <><h1>주문 관리</h1><section className="panel stack">
    <form className="links">
      <label>주문 번호<input name="q" defaultValue={search} /></label>
      <label>주문 상태<select name="status" defaultValue={filter}>
        <option value="">전체</option>{Object.entries(orderLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select></label><button className="secondary">검색</button>
    </form>
    {error ? <p className="message error" role="alert">주문을 불러올 수 없습니다.</p>
      : !data.length ? <p>조회된 주문이 없습니다.</p>
      : <div className="table-wrapper"><table><thead><tr>
        {['주문 번호','수령인','주문일','상태','주문 금액'].map(label => <th key={label} scope="col">{label}</th>)}
      </tr></thead><tbody>{data.map(row => <tr key={row.id}>
        <td><a href={`/admin/orders/${row.id}`}>{row.order_number}</a>{row.payment_mode === 'test' && ' (테스트)'}</td><td>{row.recipient}</td>
        <td>{new Date(row.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</td>
        <td>{isOrderStatus(row.status) ? orderLabels[row.status] : row.status}</td><td>{currency.format(row.total)}</td>
      </tr>)}</tbody></table></div>}
    <div className="links">{index > 0 && <a href={link(index - 1)}>이전 목록</a>}{(count ?? 0) > (index + 1) * 20 && <a href={link(index + 1)}>다음 목록</a>}</div>
  </section></>;
}
