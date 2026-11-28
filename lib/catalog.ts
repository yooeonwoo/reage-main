import imported from '@/public/content/products.json';
import { supabase } from '@/lib/supabase';

export type Channel = 'general' | 'professional';
export type Product = {
  slug: string; name: string; product_code: string; category: string; summary: string;
  description: string; images: string[]; stock: number; status: 'draft' | 'active' | 'archived';
};
export type Offer = { channel: Channel; price: number; sale_price: number | null; visible: boolean; min_quantity: number; max_quantity: number };
export type Listing = { product: Product; offer: Offer };

export const currency = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' });

export async function getCatalog(channel: Channel, slug?: string): Promise<{ items: Listing[]; unavailable: boolean }> {
  const db = await supabase();
  if (db) {
    let query = db.from('reage_products').select('slug,name,product_code,category,summary,description,images,stock,status,reage_offers!inner(channel,price,sale_price,visible,min_quantity,max_quantity)')
      .eq('status', 'active').eq('reage_offers.visible', true).eq('reage_offers.channel', channel).order('name');
    if (slug) query = query.eq('slug', slug);
    const { data, error } = await query;
    if (!error) return {
      items: data.flatMap(({ reage_offers, ...product }) => reage_offers[0] ? [{ product: product as Product, offer: reage_offers[0] as Offer }] : []),
      unavailable: false,
    };
    if (!['42P01', 'PGRST205', 'PGRST200'].includes(error.code) || channel === 'professional') return { items: [], unavailable: true };
  }
  if (channel === 'professional') return { items: [], unavailable: true };
  return {
    items: imported.filter((item) => !slug || item.slug === slug).map((item) => ({
      product: {
        slug: item.slug, product_code: item.slug.toUpperCase(), name: item.name, category: '크림',
        summary: item.summaryDescription, description: [item.description, `특징\n${item.features}`, `사용 방법\n${item.howToUse.replaceAll('\\n', '\n')}`, `전성분\n${item.ingredients}`, `제조국\n${item.origin}`].join('\n\n'),
        images: [item.imageUrl], stock: 0, status: 'active',
      },
      offer: { channel, price: Number(item.priceConsumer), sale_price: null, visible: true, min_quantity: 1, max_quantity: 99 },
    })),
    unavailable: false,
  };
}
