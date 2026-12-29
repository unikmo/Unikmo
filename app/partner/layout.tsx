import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true, noarchive: true },
  title: 'UNIKMO Partner Portal',
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#FCF9F4] text-[#22323A]">{children}</div>;
}
