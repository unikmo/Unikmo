'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Enquiry {
  id: number;
  name: string;
  airline: string;
  role: string;
  email: string;
  hub: string;
  message: string;
  status: string;
  created_at: string;
}

export default function AirlineEnquiriesAdminPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [newCount, setNewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/airline-enquiries', { credentials: 'include', cache: 'no-store' });
        if (res.status === 401) {
          router.push('/admin/login');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load');
        setRows(data.enquiries || []);
        setNewCount(data.newCount || 0);
        if (data.newCount > 0) {
          await fetch('/api/admin/airline-enquiries', { method: 'POST', credentials: 'include' });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 text-[#263039]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Airline pilot enquiries</h1>
          <p className="mt-2 text-sm text-[#6c7275]">Submissions from the /airlines direct pilot enquiry form.</p>
        </div>
        {newCount > 0 && (
          <span role="status" className="rounded-full bg-[#7A1F1F] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white">
            {newCount} new
          </span>
        )}
      </header>

      {loading ? (
        <p className="text-sm text-[#6c7275]">Loading…</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-700">{error}</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-[#e6dfd5] bg-white p-6 text-sm text-[#6c7275]">No airline pilot enquiries yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#e6dfd5] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#f5eee5] text-xs uppercase tracking-wider text-[#827b70]">
              <tr>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Airline</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Work email</th>
                <th className="px-4 py-3">Hub / airport</th>
                <th className="px-4 py-3">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee8df]">
              {rows.map((row) => (
                <tr key={row.id} className={row.status === 'new' ? 'bg-[#fff8ec]' : ''}>
                  <td className="whitespace-nowrap px-4 py-3">{new Date(row.created_at).toLocaleString('en-GB', { timeZone: 'Europe/Berlin' })}</td>
                  <td className="px-4 py-3">{row.name}</td>
                  <td className="px-4 py-3">{row.airline}</td>
                  <td className="px-4 py-3">{row.role}</td>
                  <td className="px-4 py-3">{row.email}</td>
                  <td className="px-4 py-3">{row.hub}</td>
                  <td className="max-w-[320px] px-4 py-3 whitespace-pre-wrap">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
