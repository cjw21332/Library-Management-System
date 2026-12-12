import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookMarked, CalendarDays, RefreshCw, Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, BookCover, Button, ConfirmDialog, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { dueLabel, fmtDate } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import type { Loan } from '../types/api';

const MAX_RENEWALS = 1;

export default function MyLoansPage() {
  const { data, error, loading, reload } = useLoad(() => api.loans('active'), []);
  const [confirm, setConfirm] = useState<{ loan: Loan; action: 'return' | 'renew' } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      const res = confirm.action === 'return' ? await api.returnBook(confirm.loan.id) : await api.renew(confirm.loan.id);
      toast.success(res.message ?? 'Done');
      setConfirm(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const loans = data ?? [];
  return (
    <div>
      <PageHeader title="My loans" description="Books you currently have checked out. You may renew each loan once if it isn't overdue."
        actions={<Link to="/books" className="text-sm font-semibold text-brand-700 hover:underline">Borrow another book →</Link>} />

      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : loans.length === 0 ? (
        <EmptyState icon={<BookMarked className="h-6 w-6" />} title="No books checked out"
          action={<Link to="/books" className="inline-flex rounded-xl bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-900">Browse the catalog</Link>}>
          When you borrow a book it will appear here with its due date.
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {loans.map((l) => {
              const due = dueLabel(l.due_date);
              const canRenew = !l.overdue && l.renewals < MAX_RENEWALS;
              return (
                <motion.li key={l.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                  className={`card flex gap-4 p-4 ${l.overdue ? 'border-red-200 bg-red-50/40' : ''}`}>
                  <BookCover src={l.cover_url} title={l.title} author={l.author} className="h-32 w-[86px] shrink-0 shadow-sm" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="line-clamp-2 font-semibold text-slate-900">{l.title}</p>
                    <p className="truncate text-sm text-slate-500">{l.author}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={due.tone}>{due.text}</Badge>
                      {l.renewals > 0 && <Badge>Renewed</Badge>}
                    </div>
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                      <CalendarDays className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                      <span>Due {fmtDate(l.due_date)}<span className="block text-slate-400">Borrowed {fmtDate(l.borrowed_at)}</span></span>
                    </p>
                    <div className="mt-auto flex gap-2 pt-3">
                      <Button variant="secondary" className="flex-1 px-3 py-2" disabled={!canRenew}
                        title={canRenew ? 'Extend by 14 days' : l.overdue ? 'Overdue books cannot be renewed' : 'Already renewed'}
                        onClick={() => setConfirm({ loan: l, action: 'renew' })}>
                        <RefreshCw className="h-4 w-4" /> Renew
                      </Button>
                      <Button className="flex-1 px-3 py-2" onClick={() => setConfirm({ loan: l, action: 'return' })}>
                        <Undo2 className="h-4 w-4" /> Return
                      </Button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <ConfirmDialog
        open={!!confirm} loading={busy} onClose={() => !busy && setConfirm(null)} onConfirm={run}
        title={confirm?.action === 'return' ? 'Return this book?' : 'Renew this loan?'}
        confirmLabel={confirm?.action === 'return' ? 'Yes, return it' : 'Renew for 14 days'}
        body={confirm && (confirm.action === 'return'
          ? <>Mark <b>{confirm.loan.title}</b> as returned. Please drop the physical copy at the circulation desk.</>
          : <>Extend <b>{confirm.loan.title}</b> by 14 days. Each loan can be renewed once.</>)}
      />
    </div>
  );
}
