import { CatalogDetail } from '@/app/catalog-ui';
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CatalogDetail channel="general" slug={slug} />;
}
