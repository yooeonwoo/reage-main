import { StoreFrame } from '@/app/ui';
import { getCatalog } from '@/lib/catalog';
import { session } from '@/lib/supabase';
import { CartItems } from './cart-client';

export const metadata = { title: '장바구니' };

export default async function CartPage() {
  const [{ items }, { db, user }] = await Promise.all([getCatalog('general'), session()]);
  const access = user && db ? await db.rpc('can_access_reage_professional') : null;
  const professional = access?.data === true ? (await getCatalog('professional')).items : [];
  const names = Object.fromEntries([...items, ...professional].map(({ product, offer }) => [`${offer.channel}/${product.slug}`, product.name]));
  return <StoreFrame title="장바구니"><CartItems names={names} /></StoreFrame>;
}
