import { StoreFrame } from '@/app/ui';
import { requireProfessional } from '@/lib/supabase';
import { getProfessionalCatalog } from '@/lib/catalog';
import { paymentConfig } from '@/lib/toss-payment';
import { CheckoutForm } from './checkout-form';

export const metadata = { title: '주문' };

export default async function CheckoutPage() {
  const { db, user } = await requireProfessional('/checkout');
  const config = paymentConfig();
  const [member, catalog] = config ? await Promise.all([
    db.from('reage_members').select('full_name,phone,postal_code,address,address_detail').eq('user_id', user.id).maybeSingle(),
    getProfessionalCatalog(),
  ]) : [null, null];
  return <StoreFrame title="주문" narrow>
    {config && catalog && !catalog.unavailable
      ? <CheckoutForm request={crypto.randomUUID()} member={member?.data ?? undefined}
        catalog={Object.fromEntries(catalog.items.map(({ product, offer }) => [product.slug,
          { name: product.name, price: offer.sale_price ?? offer.price, min: offer.min_quantity, max: Math.min(product.stock, offer.max_quantity) }]))} />
      : <p className="panel">{config ? '주문 상품을 불러올 수 없습니다.' : '결제 설정을 준비 중입니다.'}</p>}
    <a href="/cart">장바구니로 돌아가기</a>
  </StoreFrame>;
}
