import { redirect } from 'next/navigation';
import { partnerFromCookies } from '@/lib/partner-auth';
import PartnerPortal from './portal';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default async function PartnerHomePage() {
  const partner = await partnerFromCookies();
  if (!partner) redirect('/partner/login');
  return <PartnerPortal initialName={partner.name} initialCredits={partner.digitalCredits} initialType={partner.type} />;
}
