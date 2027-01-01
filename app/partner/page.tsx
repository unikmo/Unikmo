import { redirect } from 'next/navigation';
import { partnerFromCookies } from '@/lib/partner-auth';
import PartnerPortal from './portal';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default async function PartnerHomePage() {
  const partner = await partnerFromCookies();
  if (!partner) redirect('/partner/login');
  if (!partner.emailVerifiedAt) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
        <h1 className="font-serif text-4xl">Verify your account</h1>
        <p className="mt-3 text-sm text-[#22323A]/70">Open the magic link from UNIKMO before using the portal.</p>
      </main>
    );
  }
  return <PartnerPortal initialName={partner.name} initialCredits={partner.digitalCredits} initialType={partner.type} />;
}
