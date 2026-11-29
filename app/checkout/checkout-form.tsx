'use client';

import { useActionState, useState } from 'react';
import { useProfessionalCart } from '@/app/cart/cart-client';
import { Feedback } from '@/app/ui';
import { createCheckout } from './actions';

type CatalogItem = { name: string; price: number; min: number; max: number };
type Defaults = { full_name?: string; phone?: string; postal_code?: string; address?: string; address_detail?: string };
const won = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' });

export function CheckoutForm({ request, catalog, member }: { request: string; catalog: Record<string, CatalogItem>; member?: Defaults }) {
  const lines = useProfessionalCart();
  const [details, setDetails] = useState({ recipient: member?.full_name ?? '', phone: member?.phone ?? '',
    postal: member?.postal_code ?? '', street: member?.address ?? '', detail: member?.address_detail ?? '', coupon: '' });
  const [state, action, pending] = useActionState(createCheckout, {});
  function input(name: keyof typeof details) {
    return { name, value: details[name], onChange: (event: React.ChangeEvent<HTMLInputElement>) => setDetails(old => ({ ...old, [name]: event.target.value })) };
  }
  if (!lines.length) return <p className="panel">장바구니에 상품을 담아 주세요.</p>;
  const valid = lines.every(line => catalog[line.slug] && line.quantity >= catalog[line.slug].min && line.quantity <= catalog[line.slug].max);
  return <form action={action} className="stack">
    <input type="hidden" name="request" value={request} />
    <input type="hidden" name="cart" value={JSON.stringify(lines)} />
    <section className="panel">
      <h2>주문 상품</h2>
      <ul>{lines.map(line => <li key={line.slug}>{catalog[line.slug]?.name ?? line.slug} · {line.quantity}개
        {catalog[line.slug] && ` · ${won.format(catalog[line.slug].price * line.quantity)}`}</li>)}</ul>
      {!valid && <p className="message error">판매 상태 또는 구매 가능 수량이 변경되었습니다. 장바구니에서 수량을 확인해 주세요.</p>}
    </section>
    <section className="panel stack">
      <h2>배송지</h2>
      <label>받는 분<input {...input('recipient')} autoComplete="shipping name" maxLength={80} required /></label>
      <label>연락처<input {...input('phone')} autoComplete="shipping tel" type="tel" maxLength={15} required /></label>
      <label>우편번호<input {...input('postal')} autoComplete="shipping postal-code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required /></label>
      <label>주소<input {...input('street')} autoComplete="shipping address-line1" maxLength={200} required /></label>
      <label>상세 주소<input {...input('detail')} autoComplete="shipping address-line2" maxLength={120} /></label>
      <label>쿠폰 코드 (선택)<input {...input('coupon')} maxLength={40} /></label>
    </section>
    <Feedback {...state} />
    <div><button disabled={pending || !valid}>{pending ? '주문 생성 중' : '주문 금액 확인'}</button></div>
  </form>;
}
