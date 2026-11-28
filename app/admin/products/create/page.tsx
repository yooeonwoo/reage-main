import { requireAdmin } from '@/lib/supabase';
import { saveProduct } from '../actions';
import { ProductForm } from '../product-form';

export default async function AdminCreateProduct() {
  const { db } = await requireAdmin();
  const { data } = await db.from('reage_products').select('category').order('category');
  const categories = [...new Set(data?.map((row) => row.category))];
  return <><h1>상품 등록</h1><ProductForm categories={categories} offers={[]} save={saveProduct.bind(null, null)} /></>;
}
