import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/supabase';
import type { Offer, Product } from '@/lib/catalog';
import { saveProduct } from '../../actions';
import { ProductForm } from '../../product-form';

export default async function AdminEditProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { db } = await requireAdmin();
  const { slug } = await params;
  const [{ data, error }, categories] = await Promise.all([
    db.from('reage_products').select('*,reage_offers(price,sale_price,visible,min_quantity,max_quantity)')
      .eq('slug', slug).eq('reage_offers.channel', 'professional').maybeSingle(),
    db.from('reage_products').select('category').order('category'),
  ]);
  if (error) return <><h1>상품 수정</h1><p role="alert" className="message error">상품 정보를 불러올 수 없습니다.</p></>;
  if (!data) notFound();
  const { reage_offers, ...product } = data;
  return <><h1>상품 수정</h1><ProductForm item={product as Product} offer={reage_offers[0] as Offer | undefined}
    categories={[...new Set(categories.data?.map((row) => row.category))]} save={saveProduct.bind(null, slug)} /></>;
}
