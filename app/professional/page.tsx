import { Catalog } from '@/app/catalog-ui';
import { requireProfessional } from '@/lib/supabase';

export const metadata = { title: '전문가몰' };

export default async function ProfessionalPage() {
  await requireProfessional();
  return <Catalog channel="professional" />;
}
