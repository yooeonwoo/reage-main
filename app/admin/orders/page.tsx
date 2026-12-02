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
  return (
    <div className="ops-workspace">
      <div className="ops-title">
        <div><h1>주문 관리</h1><p>주문, 결제 및 배송 상태를 확인하고 처리합니다.</p></div>
        <span className="ops-status">현재 보기 · {filter ? orderLabels[filter] : '전체 주문'}</span>
      </div>
      <section className="panel stack">
        <h2>검색 및 필터</h2>
        <form className="ops-filters">
          <label>주문 번호<input name="q" defaultValue={search} placeholder="주문 번호 검색" /></label>
          <label>주문 상태<select name="status" defaultValue={filter}>
            <option value="">전체</option>{Object.entries(orderLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
          <button>검색</button>
          {(search || filter) && <a className="button secondary" href="/admin/orders">초기화</a>}
        </form>
      </section>
      <section className="panel stack">
        <div className="ops-list-heading"><h2>주문 목록</h2>{count !== null && <p>검색 결과 {count.toLocaleString('ko-KR')}건</p>}</div>
        {error ? <p className="message error" role="alert">주문을 불러올 수 없습니다.</p>
          : !data.length ? <p className="ops-list-empty">조회된 주문이 없습니다.</p>
          : <div className="table-wrapper"><table><thead><tr>
            {['주문 번호', '수령인', '주문일', '상태', '주문 금액'].map(label => <th key={label} scope="col">{label}</th>)}
          </tr></thead><tbody>{data.map(row => <tr key={row.id}>
            <td><a href={`/admin/orders/${row.id}`}>{row.order_number}</a>{row.payment_mode === 'test' && ' (테스트)'}</td>
            <td>{row.recipient}</td>
            <td>{new Date(row.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</td>
            <td><span className="ops-status" data-tone={orderTones[row.status]}>{isOrderStatus(row.status) ? orderLabels[row.status] : row.status}</span></td>
            <td>{currency.format(row.total)}</td>
          </tr>)}</tbody></table></div>}
        <div className="links ops-pagination">{index > 0 && <a href={link(index - 1)}>이전 목록</a>}{(count ?? 0) > (index + 1) * 20 && <a href={link(index + 1)}>다음 목록</a>}</div>
      </section>
    </div>
  );
}

const orderTones: Record<string, string> = {
  awaiting_payment: 'warning', paid: 'success', delivered: 'success', cancelled: 'error',
};
