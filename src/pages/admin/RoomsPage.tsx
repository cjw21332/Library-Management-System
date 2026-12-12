import { useState } from 'react';
import { CalendarX } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, ConfirmDialog, ErrorState } from '../../components/ui';
import { EmptyRow, Segmented, SkeletonRows, TableShell } from '../../components/admin/kit';
import { admin, type AdminReservation } from '../../lib/adminApi';
import { errorMessage } from '../../lib/api';
import { fmtTime, parseDate } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';

export default function RoomsPage() {
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming');
  const { data, error, loading, reload } = useLoad(() => admin.reservations(scope), [scope]);
  const [confirm, setConfirm] = useState<AdminReservation | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = data ?? [];
  const days = rows.reduce<Record<string, AdminReservation[]>>((acc, r) => {
    const k = r.start_time.slice(0, 10);
    (acc[k] ??= []).push(r);
    return acc;
  }, {});

  const cancel = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await admin.cancelReservation(confirm.id);
      toast.success('Reservation cancelled');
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
      <Segmented value={scope} onChange={setScope} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past and cancelled' }]} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <TableShell><SkeletonRows /></TableShell> : rows.length === 0 ? (
        <TableShell><EmptyRow>{scope === 'upcoming' ? 'No upcoming room bookings.' : 'No past bookings yet.'}</EmptyRow></TableShell>
      ) : (
        <div className={`space-y-6 transition-opacity duration-300 ${loading ? 'opacity-60' : ''}`}>
          {Object.entries(days).map(([day, list]) => (
            <section key={day}>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {parseDate(`${day} 00:00:00`).toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}
              </h2>
              <ul className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {list.map((r) => (
                  <li key={r.id} className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 last:border-b-0 sm:flex-row sm:items-center">
                    <span className="w-40 shrink-0 text-sm font-medium tabular-nums text-slate-900">{fmtTime(r.start_time)} to {fmtTime(r.end_time)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900">{r.room} <span className="font-normal text-slate-400">· up to {r.capacity}</span></p>
                      <p className="truncate text-xs text-slate-500">{r.student} ({r.student_id}) · {r.purpose}</p>
                    </div>
                    {r.status === 'cancelled' ? <Badge>Cancelled</Badge> : scope === 'upcoming' ? (
                      <Button variant="ghost" className="px-3 py-1.5 text-red-600 hover:bg-red-50" onClick={() => setConfirm(r)}><CalendarX className="h-4 w-4" aria-hidden /> Cancel</Button>
                    ) : <Badge tone="green">Completed</Badge>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <ConfirmDialog open={!!confirm} loading={busy} tone="danger" onClose={() => !busy && setConfirm(null)} onConfirm={cancel} title="Cancel this booking?" confirmLabel="Cancel booking"
        body={confirm && <>{confirm.room} for {confirm.student} on {parseDate(confirm.start_time).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })} will be released. Let the student know.</>} />
    </div>
  );
}
