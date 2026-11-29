import { StoreFrame } from '@/app/ui';
import { getProfessionalCatalog } from '@/lib/catalog';
import { session } from '@/lib/supabase';
import { CartItems } from './cart-client';

export const metadata = { title: '장바구니' };

export default async function CartPage() {
  const { db, user } = await session();
  const access = user && db ? await db.rpc('can_access_reage_professional') : null;
  const professional = access?.data === true ? (await getProfessionalCatalog()).items : [];
  const names = Object.fromEntries(professional.map(({ product }) => [product.slug, product.name]));
  return <StoreFrame title="장바구니"><CartItems names={names} /></StoreFrame>;
}
