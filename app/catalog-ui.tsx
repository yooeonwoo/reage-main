import { notFound } from 'next/navigation';
import { StoreFrame } from '@/app/ui';
import { currency, getCatalog, type Channel, type Offer } from '@/lib/catalog';
import { AddToCart } from '@/app/cart/cart-client';

function pricing(offer: Offer) {
  return <span className="sale">
    <strong>{currency.format(offer.sale_price ?? offer.price)}</strong>
    {offer.sale_price !== null && offer.sale_price < offer.price && <del className="muted">{currency.format(offer.price)}</del>}
  </span>;
}

export async function Catalog({ channel }: { channel: Channel }) {
  const { items, unavailable } = await getCatalog(channel);
  const base = channel === 'professional' ? '/professional/products' : '/products';
  return <StoreFrame title={channel === 'professional' ? '전문가몰' : '일반몰'}>
    {unavailable ? <p className="message error" role="alert">상품을 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>
      : items.length === 0 ? <p className="panel">현재 판매 중인 상품이 없습니다.</p>
      : <div className="catalog">{items.map(({ product, offer }) => <article className="panel product-card" key={product.slug}>
        <a href={`${base}/${product.slug}`}>
          {product.images[0] && <img className="product-image" src={product.images[0]} alt={product.name} loading="lazy" />}
          <h2>{product.name}</h2>
        </a>
        {product.summary && <p>{product.summary}</p>}
        {pricing(offer)}
      </article>)}</div>}
  </StoreFrame>;
}

export async function CatalogDetail({ channel, slug }: { channel: Channel; slug: string }) {
  const { items: [item], unavailable } = await getCatalog(channel, slug);
  if (unavailable) return <StoreFrame title="상품 상세"><p role="alert" className="message error">상품을 불러올 수 없습니다.</p></StoreFrame>;
  if (!item) notFound();
  const { product, offer } = item;
  return <StoreFrame title={product.name}>
    <nav aria-label="상품 위치"><a href={channel === 'professional' ? '/professional' : '/products'}>상품 목록</a></nav>
    <section className="panel product-hero">
      <div>{product.images[0] && <img className="product-image" src={product.images[0]} alt={product.name} />}</div>
      <div className="stack">
        <span className="pill">{product.category}</span>
        {pricing(offer)}
        {product.summary && <p>{product.summary}</p>}
        {product.stock >= offer.min_quantity
          ? <AddToCart channel={channel} slug={product.slug} min={offer.min_quantity} max={Math.min(product.stock, offer.max_quantity)} />
          : <p className="message">구매 가능 수량이 없습니다.</p>}
      </div>
    </section>
    <section className="panel"><h2>상품 상세 정보</h2><p className="details">{product.description}</p>
      <div className="grid">{product.images.slice(1).map((url, index) => <img key={url} className="product-image" src={url} alt={`${product.name} 상세 이미지 ${index + 1}`} loading="lazy" />)}</div>
    </section>
  </StoreFrame>;
}
