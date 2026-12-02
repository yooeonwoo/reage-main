import { requireAdmin } from '@/lib/supabase';
import { currency } from '@/lib/catalog';

const statusLabels: Record<string, string> = { active: '판매 게시', draft: '임시 저장', archived: '판매 종료' };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; saved?: string; page?: string }> }) {
  const { db } = await requireAdmin();
  const { q, status, saved, page } = await searchParams;
  const search = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  let query = db.from('reage_products').select('slug,product_code,name,category,stock,status,reage_offers(price,sale_price,visible)', { count: 'exact' })
    .eq('reage_offers.channel', 'professional')
    .order('updated_at', { ascending: false }).order('slug').range(index * 20, index * 20 + 19);
  if (search) query = query.ilike('name', `%${search.replace(/[\\%_]/g, '\\$&')}%`);
  if (status && Object.hasOwn(statusLabels, status)) query = query.eq('status', status);
  const { data, error, count } = await query;
  function pageLink(index: number) {
    return `?${new URLSearchParams({ q: search, status: status ?? '', page: String(index) })}`;
  }
  return <>
    <div className="ops-title">
      <div><h1>상품 관리</h1><p>전문가몰 상품의 진열 상태, 가격 및 재고를 관리합니다.</p></div>
      <a className="button" href="/admin/products/create">상품 등록</a>
    </div>
    {saved === '1' && <p className="message success" role="status">상품을 저장했습니다.</p>}
    <section className="panel stack">
      <h2>검색 및 운영 필터</h2>
      <form className="ops-filters">
        <label>상품명<input name="q" defaultValue={search} placeholder="상품명 검색" /></label>
        <label>판매 상태<select name="status" defaultValue={status ?? ''}><option value="">모두 보기</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button>검색</button>
        {(search || status) && <a className="button secondary" href="/admin/products">초기화</a>}
      </form>
    </section>
    <section className="panel stack">
      <div className="ops-list-heading"><h2>상품 목록</h2>{count !== null && <p>검색 결과 {count.toLocaleString('ko-KR')}건</p>}</div>
      {error ? <p className="message error" role="alert">상품을 불러올 수 없습니다.</p>
        : !data?.length ? <p className="ops-list-empty">표시할 상품이 없습니다.</p>
        : <div className="table-wrapper"><table>
          <thead><tr>{['상품명', '코드', '카테고리', '재고', '상태', '전문가몰 가격'].map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>{data.map((item) => {
            const offer = item.reage_offers[0];
            return <tr key={item.slug}>
            <td><a href={`/admin/products/${item.slug}/edit`}>{item.name}</a></td><td>{item.product_code}</td><td>{item.category}</td>
            <td>{item.stock}</td><td><span className="ops-status" data-tone={item.status === 'active' ? 'success' : undefined}>{statusLabels[item.status]}</span></td>
            <td>{offer?.visible && item.status === 'active' ? currency.format(offer.sale_price ?? offer.price) : '숨김'}</td>
          </tr>;
          })}</tbody>
        </table></div>}
      <div className="links ops-pagination">{index > 0 && <a href={pageLink(index - 1)}>이전 목록</a>}{(count ?? 0) > (index + 1) * 20 && <a href={pageLink(index + 1)}>다음 목록</a>}</div>
    </section>
  </>;
}
