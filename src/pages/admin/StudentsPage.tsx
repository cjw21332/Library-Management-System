import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Unlock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, ErrorState } from '../../components/ui';
import { EmptyRow, SearchInput, SkeletonRows, TableShell, td, th } from '../../components/admin/kit';
import { admin, type AdminStudent } from '../../lib/adminApi';
import { errorMessage } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';

export default function StudentsPage() {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  useEffect(() => { const t = setTimeout(() => setDebounced(query.trim()), 250); return () => clearTimeout(t); }, [query]);
  const { data, error, loading, reload } = useLoad(() => admin.students(debounced), [debounced]);
  const rows = data ?? [];

  const unlock = async (s: AdminStudent) => {
    setBusy(s.id);
    try {
      await admin.unlock(s.id);
      toast.success(`${s.first_name}'s account is unlocked`);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">{data ? `${rows.length} student${rows.length === 1 ? '' : 's'}` : ' '}</p>
        <SearchInput value={query} onChange={setQuery} placeholder="Search ID, name or email" />
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <TableShell loading={loading && !!data} empty={!loading && rows.length === 0 ? <EmptyRow>No students match “{query}”.</EmptyRow> : undefined}>
          {loading && !data ? <SkeletonRows /> : rows.length > 0 && (
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/60"><tr>
                <th className={th}>Student</th><th className={th}>Course</th><th className={th}>Loans</th><th className={th}>Joined</th><th className={th}>Account</th><th className={th}><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className={td}><div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{s.first_name[0]}{s.last_name[0]}</span>
                      <div className="min-w-0"><p className="truncate font-medium text-slate-900">{s.first_name} {s.last_name}</p><p className="truncate text-xs text-slate-500">{s.student_id} · {s.email}</p></div>
                    </div></td>
                    <td className={`${td} text-slate-600`}>{s.course ?? '—'}{s.year_level && <span className="text-xs text-slate-400"> · Year {s.year_level}</span>}</td>
                    <td className={td}>
                      <Link to={`/admin/circulation?status=all`} className="tabular-nums text-slate-700 hover:underline">{s.active_loans} active</Link>
                      {s.overdue > 0 && <Badge tone="red">{s.overdue} overdue</Badge>}
                      <p className="text-xs text-slate-400">{s.total_loans} all time</p>
                    </td>
                    <td className={`${td} tabular-nums text-slate-600`}>{fmtDate(s.created_at)}</td>
                    <td className={td}>{s.locked ? <Badge tone="red">Locked</Badge> : <Badge tone="green">Active</Badge>}</td>
                    <td className={`${td} text-right`}>{!!s.locked && <Button variant="secondary" className="px-3 py-1.5" loading={busy === s.id} onClick={() => unlock(s)}><Unlock className="h-4 w-4" aria-hidden /> Unlock</Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </TableShell>
      )}
    </div>
  );
}
