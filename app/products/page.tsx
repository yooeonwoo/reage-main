import { Catalog } from '@/app/catalog-ui';
export const metadata = { title: '일반몰' };
export default function ProductsPage() {
  return <Catalog channel="general" />;
}
