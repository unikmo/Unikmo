import type { Metadata } from 'next';

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true, noarchive: true },
  title: 'UNIKMO',
};

export default function RevealLayout({ children }: { children: React.ReactNode }) {
  return children;
}
