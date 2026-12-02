import { requireAdmin } from '@/lib/supabase';

export default async function ShippingPage({ searchParams }: { searchParams: Promise<{ date?: string; page?: string }> }) {
  const { db } = await requireAdmin();
  const { date, page } = await searchParams;
  const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + 'T00:00:00+09:00') : null;
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short' }).format(new Date());
  const selected = parsed && Number.isFinite(parsed.getTime()) && parsed.getUTCFullYear() >= 2000 ? date! : today;
  const start = new Date(selected + 'T00:00:00+09:00');
  const end = new Date(start.getTime() + 86400000);
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  const { data, count, error } = await db.from('reage_orders').select('id,order_number,recipient,carrier,tracking_number,shipped_at,payment_mode', { count: 'exact' })
    .gte('shipped_at', start.toISOString()).lt('shipped_at', end.toISOString()).order('shipped_at', { ascending: false }).order('id').range(index * 20, index * 20 + 19);
  const link = (pageIndex: number) => `?${new URLSearchParams({ date: selected, page: String(pageIndex) })}`;
  return <><div className="ops-title"><div><h1>발송 관리</h1><p>발송일별 주문과 운송장 정보를 확인합니다.</p></div></div>
    <section className="panel stack">
      <h2>발송일 검색</h2>
      <form className="ops-filters"><label>발송일<input name="date" type="date" defaultValue={selected} required /></label><button>조회</button></form>
    </section>
    <section className="panel stack">
    <div className="ops-list-heading"><h2>발송 목록</h2>{count !== null && <p>검색 결과 {count.toLocaleString('ko-KR')}건</p>}</div>
    {error ? <p className="message error" role="alert">발송 내역을 불러올 수 없습니다.</p>
      : !data.length ? <p className="ops-list-empty">선택한 날에 발송한 주문이 없습니다.</p>
      : <div className="table-wrapper"><table><thead><tr>
        {['주문 번호','수령인','택배사','운송장 번호','발송 시각'].map(label => <th key={label} scope="col">{label}</th>)}
      </tr></thead><tbody>{data.map(row => <tr key={row.id}>
        <td><a href={`/admin/orders/${row.id}`}>{row.order_number}</a>{row.payment_mode === 'test' && ' (테스트)'}</td><td>{row.recipient}</td><td>{row.carrier}</td>
        <td>{row.tracking_number}</td><td>{new Date(row.shipped_at).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul' })}</td>
      </tr>)}</tbody></table></div>}
    <div className="links ops-pagination">{index > 0 && <a href={link(index - 1)}>이전 목록</a>}{(count ?? 0) > (index + 1) * 20 && <a href={link(index + 1)}>다음 목록</a>}</div>
  </section></>;
}
