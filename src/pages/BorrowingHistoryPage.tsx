import { useState } from 'react';
import { History } from 'lucide-react';
import { Badge, BookCover, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { dueLabel, fmtDate, parseDate } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import type { Loan } from '../types/api';

const tabs = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'On loan' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'returned', label: 'Returned' },
] as const;

function status(l: Loan) {
  if (l.status === 'returned') {
    const late = parseDate(l.returned_at!) > parseDate(l.due_date);
    return <Badge tone={late ? 'amber' : 'green'}>{late ? 'Returned late' : 'Returned'}</Badge>;
  }
  const due = dueLabel(l.due_date);
  return <Badge tone={due.tone}>{due.text}</Badge>;
}

export default function BorrowingHistoryPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('all');
  const { data, error, loading, reload } = useLoad(() => api.loans(tab), [tab]);
  const rows = data ?? [];

  return (
    <div>
      <PageHeader title="Borrowing history" description="Every book you've borrowed from the library." />

      <div className="mb-5 inline-flex rounded-xl bg-slate-100 p-1" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : rows.length === 0 ? (
        <EmptyState icon={<History className="h-6 w-6" />} title="Nothing here yet">
          {tab === 'all' ? "You haven't borrowed any books yet." : 'No loans in this category.'}
        </EmptyState>
      ) : (
        <div className={`card overflow-hidden ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full text-left text-sm">
            <thead className="hidden bg-slate-50 text-xs uppercase tracking-wide text-slate-500 sm:table-header-group">
              <tr>
                <th className="px-5 py-3 font-medium">Book</th>
                <th className="px-5 py-3 font-medium">Borrowed</th>
                <th className="px-5 py-3 font-medium">Due</th>
                <th className="px-5 py-3 font-medium">Returned</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((l) => (
                <tr key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 sm:table-row sm:p-0">
                  <td className="flex w-full items-center gap-3 sm:w-auto sm:px-5 sm:py-3">
                    <BookCover compact src={l.cover_url} title={l.title} className="h-12 w-8 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{l.title}</p>
                      <p className="truncate text-xs text-slate-500">{l.author}</p>
                    </div>
                  </td>
                  <td className="w-full text-xs text-slate-500 sm:hidden">
                    {fmtDate(l.borrowed_at)} → due {fmtDate(l.due_date)}{l.returned_at && ` · returned ${fmtDate(l.returned_at)}`}
                  </td>
                  <td className="hidden text-slate-500 sm:table-cell sm:px-5 sm:py-3">{fmtDate(l.borrowed_at)}</td>
                  <td className="hidden text-slate-500 sm:table-cell sm:px-5 sm:py-3">{fmtDate(l.due_date)}</td>
                  <td className="hidden text-slate-500 sm:table-cell sm:px-5 sm:py-3">{l.returned_at ? fmtDate(l.returned_at) : '—'}</td>
                  <td className="sm:px-5 sm:py-3">{status(l)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
