import { CatalogDetail } from '@/app/catalog-ui';
import { requireProfessional } from '@/lib/supabase';

export default async function ProfessionalProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireProfessional(`/professional/products/${encodeURIComponent(slug)}`);
  return <CatalogDetail channel="professional" slug={slug} />;
}
