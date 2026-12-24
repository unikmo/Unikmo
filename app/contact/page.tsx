import type { Metadata } from 'next';
import LegalPageShell from '@/components/LegalPageShell';
import ContactForm from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact | UNIKMO',
  description: 'Contact UNIKMO about a luxury hotel pilot or support for your existing card.',
  alternates: { canonical: 'https://www.unikmo.com/contact' },
};

export default function ContactPage() {
  return (
    <LegalPageShell
      eyebrow="Get in touch"
      title="Contact"
      intro="Contact us about your hotel’s guest experience, an existing order or memory, a lost access code, or a privacy request."
    >
      <ContactForm />

    </LegalPageShell>
  );
}
