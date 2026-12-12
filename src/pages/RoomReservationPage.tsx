import { useMemo, useState } from 'react';
import { addDays, format, isWeekend } from 'date-fns';
import { CalendarClock, CalendarX, ChevronLeft, ChevronRight, Users, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Modal, PageHeader, Spinner } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { fmtDateTime, fmtTime, parseDate } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import type { Reservation, Room } from '../types/api';

const OPEN = 8, CLOSE = 18, STEP = 30, MAX_DAYS_AHEAD = 30;
const iso = (d: Date) => format(d, 'yyyy-MM-dd');
const minutesOf = (s: string) => { const d = parseDate(s); return d.getHours() * 60 + d.getMinutes(); };
const label = (m: number) => format(new Date(2000, 0, 1, Math.floor(m / 60), m % 60), 'h:mm a');

function firstBookableDay() {
  let d = new Date();
  if (d.getHours() * 60 + d.getMinutes() >= CLOSE * 60 - STEP) d = addDays(d, 1);
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}

// Booked minutes ranges for a room, plus "already past" for today.
function blockedRanges(room: Room, date: string): [number, number][] {
  const r: [number, number][] = room.bookings.map((b) => [minutesOf(b.start_time), minutesOf(b.end_time)]);
  if (date === iso(new Date())) { const now = new Date(); r.push([0, now.getHours() * 60 + now.getMinutes() + 1]); }
  return r;
}
const overlaps = (ranges: [number, number][], s: number, e: number) => ranges.some(([a, b]) => s < b && e > a);

function Timeline({ room, date }: { room: Room; date: string }) {
  const total = (CLOSE - OPEN) * 60;
  const pct = (m: number) => `${((m - OPEN * 60) / total) * 100}%`;
  return (
    <div>
      <div className="relative h-3 overflow-hidden rounded-full bg-emerald-100" aria-hidden>
        {date === iso(new Date()) && (
          <div className="absolute inset-y-0 left-0 bg-slate-200" style={{ width: pct(Math.min(Math.max(new Date().getHours() * 60 + new Date().getMinutes(), OPEN * 60), CLOSE * 60)) }} />
        )}
        {room.bookings.map((b) => (
          <div key={b.start_time} className={`absolute inset-y-0 ${b.mine ? 'bg-violet-500' : 'bg-slate-400'}`}
            style={{ left: pct(minutesOf(b.start_time)), width: `calc(${pct(minutesOf(b.end_time))} - ${pct(minutesOf(b.start_time))})` }} />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>8 AM</span><span>1 PM</span><span>6 PM</span></div>
      <p className="mt-2 text-xs text-slate-500">
        {room.bookings.length ? (
          <>Booked: {room.bookings.map((b, i) => (
            <span key={b.start_time} className={b.mine ? 'font-medium text-violet-700' : undefined}>
              {i > 0 && ', '}{fmtTime(b.start_time)}–{fmtTime(b.end_time)}{b.mine ? ' (you)' : ''}
            </span>
          ))}</>
        ) : 'Free all day'}
      </p>
    </div>
  );
}

function ReserveForm({ room, date, onDone, onCancel }: { room: Room; date: string; onDone: () => void; onCancel: () => void }) {
  const blocked = useMemo(() => blockedRanges(room, date), [room, date]);
  const starts = useMemo(() => {
    const out: number[] = [];
    for (let m = OPEN * 60; m <= CLOSE * 60 - STEP; m += STEP) if (!overlaps(blocked, m, m + STEP)) out.push(m);
    return out;
  }, [blocked]);
  const [start, setStart] = useState<number | ''>(starts[0] ?? '');
  const [duration, setDuration] = useState(60);
  const [purpose, setPurpose] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const durations = [30, 60, 90, 120, 150, 180].filter((d) => start !== '' && start + d <= CLOSE * 60 && !overlaps(blocked, start, start + d));
  const dur = durations.includes(duration) ? duration : durations[durations.length - 1] ?? 30;

  if (!starts.length) return (
    <div>
      <p className="text-sm text-slate-600">This room is fully booked for the selected day. Try another date or room.</p>
      <div className="mt-6 flex justify-end"><Button variant="secondary" onClick={onCancel}>Close</Button></div>
    </div>
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (start === '' || !purpose.trim()) return setErr('Please choose a time and describe the purpose.');
    const t = (m: number) => `${date}T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    setSaving(true);
    setErr(null);
    try {
      const res = await api.reserve({ room_id: room.id, start_time: t(start), end_time: t(start + dur), purpose: purpose.trim() });
      toast.success(res.message ?? 'Room reserved');
      onDone();
    } catch (e) {
      setErr(errorMessage(e, 'Could not reserve the room'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-500">{format(parseDate(`${date} 00:00:00`), 'EEEE, MMMM d, yyyy')} · up to {room.capacity} people</p>
      {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-medium text-slate-700">Start time
          <select className="field mt-1.5" value={start} onChange={(e) => setStart(Number(e.target.value))} required>
            {starts.map((m) => <option key={m} value={m}>{label(m)}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">Duration
          <select className="field mt-1.5" value={dur} onChange={(e) => setDuration(Number(e.target.value))}>
            {durations.map((d) => <option key={d} value={d}>{d < 60 ? `${d} min` : `${d / 60} hr${d > 60 ? 's' : ''}`}</option>)}
          </select>
        </label>
      </div>
      {start !== '' && <p className="text-xs text-slate-500">Ends at {label(start + dur)}</p>}
      <label className="block text-sm font-medium text-slate-700">Purpose <span className="text-red-500">*</span>
        <textarea className="field mt-1.5" rows={3} maxLength={255} required value={purpose} onChange={(e) => setPurpose(e.target.value)}
          placeholder="e.g. Group study for Data Structures finals" />
        <span className="mt-1 block text-right text-xs font-normal text-slate-400">{purpose.length}/255</span>
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" loading={saving}>Confirm reservation</Button>
      </div>
    </form>
  );
}

export default function RoomReservationPage() {
  const [date, setDate] = useState(() => iso(firstBookableDay()));
  const { data, error, loading, reload } = useLoad(() => api.rooms(date), [date]);
  const [selected, setSelected] = useState<Room | null>(null);
  const [cancelling, setCancelling] = useState<Reservation | null>(null);
  const [busy, setBusy] = useState(false);
  const weekend = isWeekend(parseDate(`${date} 00:00:00`));
  const today = iso(new Date()), maxDay = iso(addDays(new Date(), MAX_DAYS_AHEAD));

  const shift = (days: number) => {
    let d = addDays(parseDate(`${date} 00:00:00`), days);
    while (isWeekend(d)) d = addDays(d, days);
    const next = iso(d);
    if (next >= today && next <= maxDay) setDate(next);
  };

  const cancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try {
      await api.cancelReservation(cancelling.id);
      toast.success('Reservation cancelled');
      setCancelling(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Study rooms" description="Reserve a room for 30 minutes to 3 hours, Monday to Friday, 8:00 AM to 6:00 PM." />

      {!!data?.my_reservations.length && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Your upcoming reservations</h2>
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.my_reservations.map((r) => (
              <li key={r.id} className="card flex items-start gap-3 border-violet-200 p-4">
                <div className="rounded-lg bg-violet-100 p-2 text-violet-700"><CalendarClock className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">{r.room_name}</p>
                  <p className="text-sm text-slate-600">{fmtDateTime(r.start_time)} – {fmtTime(r.end_time)}</p>
                  <p className="mt-1 truncate text-xs text-slate-500">{r.purpose}</p>
                </div>
                {parseDate(r.start_time) > new Date() && (
                  <button onClick={() => setCancelling(r)} className="text-sm font-medium text-red-600 hover:underline">Cancel</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="card mb-6 flex flex-wrap items-center gap-3 p-3">
        <button onClick={() => shift(-1)} disabled={date <= today} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30" aria-label="Previous day">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <input type="date" value={date} min={today} max={maxDay} aria-label="Reservation date"
          onChange={(e) => e.target.value && setDate(e.target.value)} className="field w-auto" />
        <button onClick={() => shift(1)} disabled={date >= maxDay} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30" aria-label="Next day">
          <ChevronRight className="h-5 w-5" />
        </button>
        <div className="ml-auto flex flex-wrap gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-300" /> Free</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Booked</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> Yours</span>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : weekend ? (
        <EmptyState icon={<CalendarX className="h-6 w-6" />} title="The library is closed on weekends">Pick a weekday to see available rooms.</EmptyState>
      ) : (
        <div className={`grid gap-5 md:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
          {data?.rooms.map((room) => (
            <div key={room.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{room.name}</h3>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500"><Users className="h-4 w-4" /> Up to {room.capacity} people</p>
                </div>
                {room.status === 'available' ? <Badge tone="green">Open</Badge> : <Badge tone="amber"><Wrench className="h-3 w-3" /> Maintenance</Badge>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{room.features.map((f) => <Badge key={f} tone="blue">{f}</Badge>)}</div>
              <div className="mt-5"><Timeline room={room} date={date} /></div>
              <Button className="mt-5" variant={room.status === 'available' ? 'primary' : 'secondary'} disabled={room.status !== 'available'} onClick={() => setSelected(room)}>
                {room.status === 'available' ? 'Reserve' : 'Unavailable'}
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Reserve ${selected?.name ?? ''}`}>
        {selected && <ReserveForm room={selected} date={date} onCancel={() => setSelected(null)} onDone={() => { setSelected(null); reload(); }} />}
      </Modal>

      <ConfirmDialog open={!!cancelling} loading={busy} tone="danger" onClose={() => !busy && setCancelling(null)} onConfirm={cancel}
        title="Cancel this reservation?" confirmLabel="Cancel reservation"
        body={cancelling && <>Your booking for <b>{cancelling.room_name}</b> on {fmtDateTime(cancelling.start_time)} will be released for others.</>} />
    </div>
  );
}
