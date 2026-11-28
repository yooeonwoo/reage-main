import { requireAdmin } from '@/lib/supabase';
import { currency } from '@/lib/catalog';

const statusLabels: Record<string, string> = { active: '판매 게시', draft: '임시 저장', archived: '판매 종료' };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; saved?: string; page?: string }> }) {
  const { db } = await requireAdmin();
  const { q, status, saved, page } = await searchParams;
  const search = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const index = Math.min(10000, Math.max(0, Number.parseInt(page ?? '0', 10) || 0));
  let query = db.from('reage_products').select('slug,product_code,name,category,stock,status,reage_offers(channel,price,sale_price,visible)', { count: 'exact' })
    .order('updated_at', { ascending: false }).order('slug').range(index * 20, index * 20 + 19);
  if (search) query = query.ilike('name', `%${search.replace(/[\\%_]/g, '\\$&')}%`);
  if (status && Object.hasOwn(statusLabels, status)) query = query.eq('status', status);
  const { data, error, count } = await query;
  function pageLink(index: number) {
    return `?${new URLSearchParams({ q: search, status: status ?? '', page: String(index) })}`;
  }
  return <>
    <h1>상품 관리</h1>
    {saved === '1' && <p className="message success" role="status">상품을 저장했습니다.</p>}
    <section className="panel stack">
      <form className="links">
        <label>상품명<input name="q" defaultValue={search} /></label>
        <label>판매 상태<select name="status" defaultValue={status ?? ''}><option value="">모두 보기</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button className="secondary">검색</button>
        <a className="button" href="/admin/products/create">상품 등록</a>
      </form>
      {error ? <p className="message error" role="alert">상품을 불러올 수 없습니다.</p>
        : !data?.length ? <p>표시할 상품이 없습니다.</p>
        : <div className="table-wrapper"><table>
          <thead><tr>{['상품명', '코드', '카테고리', '재고', '상태', '일반몰', '전문가몰'].map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>{data.map((item) => <tr key={item.slug}>
            <td><a href={`/admin/products/${item.slug}/edit`}>{item.name}</a></td><td>{item.product_code}</td><td>{item.category}</td>
            <td>{item.stock}</td><td>{statusLabels[item.status]}</td>
            {['general', 'professional'].map((channel) => {
              const offer = item.reage_offers.find((value) => value.channel === channel);
              return <td key={channel}>{offer?.visible && item.status === 'active' ? currency.format(offer.sale_price ?? offer.price) : '숨김'}</td>;
            })}
          </tr>)}</tbody>
        </table></div>}
      <div className="links">{index > 0 && <a href={pageLink(index - 1)}>이전 목록</a>}{(count ?? 0) > (index + 1) * 20 && <a href={pageLink(index + 1)}>다음 목록</a>}</div>
    </section>
  </>;
}
