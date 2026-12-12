import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BookCheck, BookCopy, BookOpen, CalendarRange, KeyRound, Library, LogIn, ScanLine, UserPlus, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, ErrorState } from '../../components/ui';
import { Kpi, Panel } from '../../components/admin/kit';
import { admin, type AdminLoan, type Overview } from '../../lib/adminApi';
import { errorMessage } from '../../lib/api';
import { dueLabel, fmtDate, fmtTime, parseDate } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';

const AVAILABLE = '#3561cc', ON_LOAN = '#d08c00'; // validated pair (dataviz validator: CVD ΔE 31.6)

function ago(s: string) {
  const mins = Math.round((Date.now() - parseDate(s).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} hr ago`;
  return fmtDate(s);
}

// Desk check-in: find a student's active loans by ID, name or title and check books in.
function DeskCheckIn({ onChanged }: { onChanged: () => void }) {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<AdminLoan[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    if (q.trim().length < 2) return setRows(null);
    const t = setTimeout(() => admin.loans('active', q.trim()).then((r) => setRows(r.data ?? [])).catch(() => setRows([])), 250);
    return () => clearTimeout(t);
  }, [q]);

  const checkIn = async (l: AdminLoan) => {
    setBusy(l.id);
    try {
      await admin.checkIn(l.id);
      toast.success(`${l.title} checked in from ${l.student}`);
      setRows((r) => r?.filter((x) => x.id !== l.id) ?? null);
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel title="Desk check-in" subtitle="Find a loan by student ID, name or book title" className="lg:col-span-2">
      <div className="relative">
        <ScanLine className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} placeholder="e.g. 23-0001 or Atomic Habits" aria-label="Find a loan to check in"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/15" />
      </div>
      <div className="mt-3" aria-live="polite">
        {rows === null ? (
          <p className="py-6 text-center text-xs text-slate-400">Type at least 2 characters to search active loans.</p>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No active loans match “{q}”.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.slice(0, 6).map((l) => {
              const due = dueLabel(l.due_date);
              return (
                <li key={l.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{l.title}</p>
                    <p className="truncate text-xs text-slate-500">{l.student} · {l.student_id}</p>
                  </div>
                  <Badge tone={due.tone}>{due.text}</Badge>
                  <Button className="px-3 py-1.5" onClick={() => checkIn(l)} loading={busy === l.id}><BookCheck className="h-4 w-4" aria-hidden /> Check in</Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}

function LoansChart({ trend }: { trend: Overview['trend'] }) {
  const max = Math.max(1, ...trend.map((t) => t.loans));
  const total = trend.reduce((a, t) => a + t.loans, 0);
  return (
    <Panel title="Loans started" subtitle={`Last 14 days · ${total} total`}>
      <div className="relative flex h-36 items-end gap-[2px] border-b border-slate-200" role="img" aria-label={`Loans per day for the last 14 days, ${total} in total`}>
        {[0.5, 1].map((f) => <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-100" style={{ bottom: `${f * 100}%` }} aria-hidden />)}
        {trend.map((t) => (
          <div key={t.date} className="group relative flex h-full flex-1 items-end justify-center">
            <div className="w-full max-w-6 rounded-t transition-opacity duration-300 group-hover:opacity-80"
              style={{ height: `${(t.loans / max) * 100}%`, minHeight: t.loans ? 4 : 0, background: AVAILABLE }} />
            <div className="pointer-events-none absolute bottom-full mb-2 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-xs text-white group-hover:block">
              {parseDate(`${t.date} 00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}: {t.loans} loan{t.loans === 1 ? '' : 's'}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-400" aria-hidden>
        <span>{fmtDate(`${trend[0].date} 00:00:00`).replace(/, \d{4}$/, '')}</span><span>Today</span>
      </div>
      <table className="sr-only"><caption>Loans per day</caption><tbody>{trend.map((t) => <tr key={t.date}><th>{t.date}</th><td>{t.loans}</td></tr>)}</tbody></table>
    </Panel>
  );
}

function CategoryChart({ rows }: { rows: Overview['categories'] }) {
  return (
    <Panel title="Shelf availability" subtitle="Copies by category"
      action={<div className="flex gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: AVAILABLE }} />On shelf</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: ON_LOAN }} />On loan</span>
      </div>}>
      <ul className="space-y-3">
        {rows.map((c) => {
          const avail = Number(c.available), total = Number(c.total), out = total - avail;
          return (
            <li key={c.category}>
              <div className="mb-1 flex justify-between text-xs"><span className="font-medium text-slate-700">{c.category}</span><span className="tabular-nums text-slate-500">{avail} of {total} on shelf</span></div>
              <div className="flex h-2 gap-[2px] overflow-hidden rounded-full bg-slate-100" title={`${avail} on shelf, ${out} on loan`}>
                {avail > 0 && <span className="rounded-full" style={{ width: `${(avail / total) * 100}%`, background: AVAILABLE }} />}
                {out > 0 && <span className="rounded-full" style={{ width: `${(out / total) * 100}%`, background: ON_LOAN }} />}
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

const activityIcon = { borrowed: BookOpen, returned: BookCheck, reserved: CalendarRange, joined: UserPlus };
const activityText = { borrowed: 'borrowed', returned: 'returned', reserved: 'booked', joined: 'joined as' };

export default function OverviewPage() {
  const { data, error, loading, reload } = useLoad(() => admin.overview(), []);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !data) return (
    <div className="space-y-6" aria-busy>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}</div>
      <div className="grid gap-6 lg:grid-cols-3"><div className="skeleton h-64 rounded-2xl lg:col-span-2" /><div className="skeleton h-64 rounded-2xl" /></div>
    </div>
  );
  const { kpis: k, trend, attention, categories, activity, rooms_today } = data!;

  return (
    <div className="space-y-6">
      {(k.overdue > 0 || k.pending_resets > 0) && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {k.overdue > 0 && (
            <Link to="/admin/circulation?status=overdue" className="flex flex-1 items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 hover:bg-red-100">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /><span className="flex-1"><b>{k.overdue}</b> overdue loan{k.overdue > 1 ? 's need' : ' needs'} follow up</span><ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
          {k.pending_resets > 0 && (
            <Link to="/admin/resets" className="flex flex-1 items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100">
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden /><span className="flex-1"><b>{k.pending_resets}</b> password reset request{k.pending_resets > 1 ? 's are' : ' is'} waiting</span><ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Kpi label="On loan" value={k.active_loans} note={`${k.loans_week} started this week`} tone="blue" icon={<BookOpen className="h-4 w-4" />} />
        <Kpi label="Overdue" value={k.overdue} note={k.overdue ? 'Needs follow up' : 'All on time'} tone={k.overdue ? 'red' : 'green'} icon={<AlertTriangle className="h-4 w-4" />} />
        <Kpi label="Due today" value={k.due_today} note="Expect at the desk" tone="amber" icon={<LogIn className="h-4 w-4" />} />
        <Kpi label="On the shelf" value={`${k.on_shelf}/${k.total_copies}`} note={`${k.titles} titles`} tone="slate" icon={<Library className="h-4 w-4" />} />
        <Kpi label="Rooms today" value={k.rooms_today} note="Approved bookings" tone="violet" icon={<CalendarRange className="h-4 w-4" />} />
        <Kpi label="Students" value={k.students} note={`${k.new_students} joined this week`} tone="green" icon={<Users className="h-4 w-4" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <DeskCheckIn onChanged={reload} />
        <Panel title="Needs attention" subtitle="Overdue or due within 2 days"
          action={<Link to="/admin/circulation" className="text-xs font-medium text-brand-700 hover:underline">All loans</Link>}>
          {attention.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Nothing due soon.</p> : (
            <ul className="divide-y divide-slate-100">
              {attention.map((l) => {
                const due = dueLabel(l.due_date);
                return (
                  <li key={l.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">{l.title}</p>
                      <Badge tone={due.tone}>{due.text}</Badge>
                    </div>
                    <p className="truncate text-xs text-slate-500">{l.student} · {l.student_id}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <LoansChart trend={trend} />
        <CategoryChart rows={categories} />
        <Panel title="Rooms today" subtitle={`${rooms_today.length} booking${rooms_today.length === 1 ? '' : 's'}`}
          action={<Link to="/admin/rooms" className="text-xs font-medium text-brand-700 hover:underline">All bookings</Link>}>
          {rooms_today.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No rooms booked today.</p> : (
            <ol className="space-y-3">
              {rooms_today.map((r) => (
                <li key={r.id} className="flex gap-3">
                  <span className="w-16 shrink-0 pt-0.5 text-xs font-medium tabular-nums text-slate-500">{fmtTime(r.start_time)}</span>
                  <div className="min-w-0 flex-1 rounded-xl bg-violet-50 px-3 py-2">
                    <p className="truncate text-sm font-medium text-violet-900">{r.room}</p>
                    <p className="truncate text-xs text-violet-700">{r.student} · until {fmtTime(r.end_time)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <Panel title="Recent activity" subtitle="Latest loans, returns, bookings and sign ups">
        {activity.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No activity yet.</p> : (
          <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {activity.map((a, i) => {
              const Icon = activityIcon[a.type];
              return (
                <li key={i} className="flex items-center gap-3 border-b border-slate-100 py-2.5 text-sm">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600"><Icon className="h-4 w-4" aria-hidden /></span>
                  <p className="min-w-0 flex-1 truncate text-slate-600"><b className="font-medium text-slate-900">{a.actor}</b> {activityText[a.type]} {a.subject}</p>
                  <span className="shrink-0 text-xs text-slate-400">{ago(a.at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <p className="flex items-center gap-2 text-xs text-slate-400"><BookCopy className="h-3.5 w-3.5" aria-hidden /> Figures update each time you open this page.</p>
    </div>
  );
}
