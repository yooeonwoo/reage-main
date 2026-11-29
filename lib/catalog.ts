import { supabase } from '@/lib/supabase';

export type Product = {
  slug: string; name: string; product_code: string; category: string; summary: string;
  description: string; images: string[]; stock: number; status: 'draft' | 'active' | 'archived';
};
export type Offer = { price: number; sale_price: number | null; visible: boolean; min_quantity: number; max_quantity: number };
export type Listing = { product: Product; offer: Offer };

export const currency = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' });

export async function getProfessionalCatalog(slug?: string): Promise<{ items: Listing[]; unavailable: boolean }> {
  const db = await supabase();
  if (!db) return { items: [], unavailable: true };
  let query = db.from('reage_products').select('slug,name,product_code,category,summary,description,images,stock,status,reage_offers!inner(price,sale_price,visible,min_quantity,max_quantity)')
    .eq('status', 'active').eq('reage_offers.visible', true).eq('reage_offers.channel', 'professional').order('name');
  if (slug) query = query.eq('slug', slug);
  const { data, error } = await query;
  if (error) return { items: [], unavailable: true };
  return {
    items: data.flatMap(({ reage_offers, ...product }) => reage_offers[0] ? [{ product: product as Product, offer: reage_offers[0] as Offer }] : []),
    unavailable: false,
  };
}
