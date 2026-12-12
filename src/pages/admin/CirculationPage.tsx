import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, BookCover, Button, ConfirmDialog, ErrorState } from '../../components/ui';
import { EmptyRow, SearchInput, Segmented, SkeletonRows, TableShell, td, th } from '../../components/admin/kit';
import { admin, type AdminLoan } from '../../lib/adminApi';
import { errorMessage } from '../../lib/api';
import { dueLabel, fmtDate, parseDate } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';

type Status = 'active' | 'overdue' | 'returned' | 'all';

export default function CirculationPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') as Status) || 'active';
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [confirm, setConfirm] = useState<AdminLoan | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDebounced(query.trim()), 250); return () => clearTimeout(t); }, [query]);
  const { data, error, loading, reload } = useLoad(() => admin.loans(status, debounced), [status, debounced]);
  const rows = data ?? [];

  const checkIn = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await admin.checkIn(confirm.id);
      toast.success(`${confirm.title} checked in`);
      setConfirm(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented value={status} onChange={(v) => setParams(v === 'active' ? {} : { status: v }, { replace: true })}
          options={[{ value: 'active', label: 'On loan' }, { value: 'overdue', label: 'Overdue' }, { value: 'returned', label: 'Returned' }, { value: 'all', label: 'All' }]} />
        <SearchInput value={query} onChange={setQuery} placeholder="Search student ID, name or title" />
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <TableShell loading={loading && !!data} empty={!loading && rows.length === 0 ? <EmptyRow>No loans match this view.</EmptyRow> : undefined}>
          {loading && !data ? <SkeletonRows /> : rows.length > 0 && (
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/60"><tr>
                <th className={th}>Book</th><th className={th}>Student</th><th className={th}>Borrowed</th><th className={th}>Due</th><th className={th}>Status</th><th className={`${th} text-right`}><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((l) => {
                  const due = dueLabel(l.due_date);
                  const late = l.returned_at && parseDate(l.returned_at) > parseDate(l.due_date);
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/60">
                      <td className={td}><div className="flex items-center gap-3">
                        <BookCover compact src={l.cover_url} title={l.title} className="h-11 w-8 shrink-0" />
                        <div className="min-w-0"><p className="truncate font-medium text-slate-900">{l.title}</p><p className="truncate text-xs text-slate-500">{l.author}</p></div>
                      </div></td>
                      <td className={td}><p className="font-medium text-slate-800">{l.student}</p><p className="text-xs tabular-nums text-slate-500">{l.student_id}</p></td>
                      <td className={`${td} tabular-nums text-slate-600`}>{fmtDate(l.borrowed_at)}</td>
                      <td className={`${td} tabular-nums text-slate-600`}>{fmtDate(l.due_date)}{l.renewals > 0 && <span className="ml-1 text-xs text-slate-400">(renewed)</span>}</td>
                      <td className={td}>{l.status === 'returned' ? <Badge tone={late ? 'amber' : 'green'}>{late ? 'Returned late' : 'Returned'} {fmtDate(l.returned_at!)}</Badge> : <Badge tone={due.tone}>{due.text}</Badge>}</td>
                      <td className={`${td} text-right`}>{l.status === 'active' && <Button variant="secondary" className="px-3 py-1.5" onClick={() => setConfirm(l)}><BookCheck className="h-4 w-4" aria-hidden /> Check in</Button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </TableShell>
      )}
      <ConfirmDialog open={!!confirm} loading={busy} onClose={() => !busy && setConfirm(null)} onConfirm={checkIn} title="Check in this book?" confirmLabel="Check in"
        body={confirm && <>Mark <b>{confirm.title}</b> as returned by {confirm.student} ({confirm.student_id}). The copy goes back on the shelf right away.</>} />
    </div>
  );
}
