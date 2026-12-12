import { useState } from 'react';
import { Copy, KeyRound, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, ConfirmDialog, ErrorState, Modal } from '../../components/ui';
import { EmptyRow, SkeletonRows, TableShell } from '../../components/admin/kit';
import { admin, type ResetRequest } from '../../lib/adminApi';
import { errorMessage } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';

export default function ResetsPage() {
  const { data, error, loading, reload } = useLoad(() => admin.resets(), []);
  const [confirm, setConfirm] = useState<{ req: ResetRequest; action: 'complete' | 'dismiss' } | null>(null);
  const [temp, setTemp] = useState<{ password: string; req: ResetRequest } | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = (data ?? []).filter((r) => r.status === 'pending');
  const handled = (data ?? []).filter((r) => r.status !== 'pending');

  const run = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.action === 'complete') {
        const res = await admin.completeReset(confirm.req.id);
        setTemp({ password: res.data!.temporary_password, req: confirm.req });
      } else {
        await admin.dismissReset(confirm.req.id);
        toast.success('Request dismissed');
      }
      setConfirm(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-1 text-sm font-semibold text-slate-900">Waiting at the desk</h2>
        <p className="mb-4 text-sm text-slate-500">Match the reference number on the student's slip, check their school ID, then reset.</p>
        {loading && !data ? <TableShell><SkeletonRows rows={3} /></TableShell> : pending.length === 0 ? (
          <TableShell><EmptyRow>No pending requests.</EmptyRow></TableShell>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {pending.map((r) => (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-mono text-lg font-semibold tracking-wider text-slate-900">{r.reference}</p>
                  <Badge tone="amber">Pending</Badge>
                </div>
                <p className="mt-3 text-sm font-medium text-slate-900">{r.student}</p>
                <p className="text-xs text-slate-500">{r.student_id} · {r.email}</p>
                <p className="mt-1 text-xs text-slate-400">Requested {fmtDateTime(r.created_at)}</p>
                <div className="mt-4 flex gap-2">
                  <Button className="flex-1 px-3 py-2" onClick={() => setConfirm({ req: r, action: 'complete' })}><ShieldCheck className="h-4 w-4" aria-hidden /> ID checked, reset</Button>
                  <Button variant="ghost" className="px-3 py-2" onClick={() => setConfirm({ req: r, action: 'dismiss' })}>Dismiss</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {handled.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">History</h2>
          <TableShell>
            <ul className="divide-y divide-slate-100">
              {handled.map((r) => (
                <li key={r.id} className="flex items-center gap-4 px-4 py-3 text-sm">
                  <span className="w-28 font-mono text-xs text-slate-500">{r.reference}</span>
                  <span className="min-w-0 flex-1 truncate text-slate-700">{r.student} · {r.student_id}</span>
                  <span className="hidden text-xs text-slate-400 sm:block">{fmtDateTime(r.created_at)}</span>
                  <Badge tone={r.status === 'completed' ? 'green' : 'slate'}>{r.status === 'completed' ? 'Reset' : 'Dismissed'}</Badge>
                </li>
              ))}
            </ul>
          </TableShell>
        </section>
      )}

      <ConfirmDialog open={!!confirm} loading={busy} tone={confirm?.action === 'dismiss' ? 'danger' : 'primary'} onClose={() => !busy && setConfirm(null)} onConfirm={run}
        title={confirm?.action === 'complete' ? 'Reset this password?' : 'Dismiss this request?'}
        confirmLabel={confirm?.action === 'complete' ? 'Reset password' : 'Dismiss'}
        body={confirm && (confirm.action === 'complete'
          ? <>Only continue if the school ID matches <b>{confirm.req.student}</b> ({confirm.req.student_id}). Their old password stops working and a temporary one is shown once.</>
          : <>Request <b>{confirm.req.reference}</b> will be closed without changing the password.</>)} />

      <Modal open={!!temp} onClose={() => setTemp(null)} title="Temporary password">
        {temp && (
          <>
            <p className="text-sm text-slate-600">Give this to <b>{temp.req.student}</b>. It is shown only once. Ask them to change it from their profile after logging in.</p>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="font-mono text-2xl font-semibold tracking-wider text-slate-900">{temp.password}</span>
              <button className="rounded-lg p-2 text-slate-500 hover:bg-white" aria-label="Copy temporary password"
                onClick={() => navigator.clipboard?.writeText(temp.password).then(() => toast.success('Copied'), () => toast.error('Copy failed'))}><Copy className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 flex justify-end"><Button onClick={() => setTemp(null)}><KeyRound className="h-4 w-4" aria-hidden /> Done</Button></div>
          </>
        )}
      </Modal>
    </div>
  );
}
