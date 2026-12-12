import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BookMarked, CalendarClock, Clock, Library, Search, Users } from 'lucide-react';
import { Badge, BookCover, ErrorState } from '../components/ui';
import { api } from '../lib/api';
import { dueLabel, fmtDate, fmtDateTime, fmtTime } from '../lib/format';
import { useLoad } from '../lib/useLoad';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function Stat({ label, value, sub, icon, tone }: { label: string; value: string | number; sub: string; icon: React.ReactNode; tone: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`rounded-lg p-2 ${tone}`}>{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="skeleton h-28 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}</div>
      <div className="grid gap-6 lg:grid-cols-3"><div className="skeleton h-72 rounded-2xl lg:col-span-2" /><div className="skeleton h-72 rounded-2xl" /></div>
    </div>
  );
}

export default function DashboardPage() {
  const { data, error, loading, reload } = useLoad(() => api.dashboard(), []);
  if (loading && !data) return <Skeleton />;
  if (error || !data) return <ErrorState message={error ?? 'Could not load your dashboard'} onRetry={reload} />;
  const { user, stats, active_loans, next_reservation, popular } = data;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-brand-900 p-6 text-white sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold-400/10" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-brand-200">{new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{greeting()}, {user.first_name}</h1>
            <p className="mt-1 text-sm text-brand-100">
              {stats.active_loans ? `You have ${stats.active_loans} book${stats.active_loans > 1 ? 's' : ''} checked out.` : 'No books checked out. Find your next read.'}
            </p>
          </div>
          <Link to="/books" className="inline-flex w-fit items-center gap-2 rounded-xl bg-gold-400 px-4 py-2.5 text-sm font-semibold text-brand-950 hover:bg-gold-500">
            <Search className="h-4 w-4" /> Browse books
          </Link>
        </div>
      </section>

      {stats.overdue > 0 && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">You have {stats.overdue} overdue book{stats.overdue > 1 ? 's' : ''}.</p>
            <p>Borrowing is paused until overdue books are returned.</p>
          </div>
          <Link to="/loans" className="font-semibold underline">Review</Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Books on loan" value={`${stats.active_loans}/${stats.max_loans}`} sub={stats.overdue ? 'Borrowing paused' : stats.active_loans >= stats.max_loans ? 'Limit reached' : `${stats.max_loans - stats.active_loans} more allowed`} icon={<BookMarked className="h-4 w-4" />} tone="bg-brand-50 text-brand-700" />
        <Stat label="Due soon" value={stats.due_soon} sub="Within the next 3 days" icon={<Clock className="h-4 w-4" />} tone="bg-amber-50 text-amber-700" />
        <Stat label="Room bookings" value={stats.upcoming_reservations} sub="Upcoming reservations" icon={<Users className="h-4 w-4" />} tone="bg-violet-50 text-violet-700" />
        <Stat label="Books borrowed" value={stats.total_borrowed} sub="All time" icon={<Library className="h-4 w-4" />} tone="bg-emerald-50 text-emerald-700" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Currently borrowed</h2>
            <Link to="/loans" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">Manage <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          {active_loans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
              Nothing checked out. <Link to="/books" className="font-semibold text-brand-700 hover:underline">Find a book</Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {active_loans.map((l) => {
                const due = dueLabel(l.due_date);
                return (
                  <li key={l.id} className="flex items-center gap-4 py-3">
                    <BookCover compact src={l.cover_url} title={l.title} className="h-16 w-11 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900">{l.title}</p>
                      <p className="truncate text-sm text-slate-500">{l.author}</p>
                    </div>
                    <div className="text-right">
                      <Badge tone={due.tone}>{due.text}</Badge>
                      <p className="mt-1 text-xs text-slate-400">{fmtDate(l.due_date)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card flex flex-col p-6">
          <h2 className="mb-4 font-semibold text-slate-900">Next room booking</h2>
          {next_reservation ? (
            <div className="flex-1 rounded-xl bg-violet-50 p-4">
              <p className="font-semibold text-violet-900">{next_reservation.room_name}</p>
              <p className="mt-1 text-sm text-violet-800">{fmtDateTime(next_reservation.start_time)} – {fmtTime(next_reservation.end_time)}</p>
              <p className="mt-2 line-clamp-2 text-sm text-violet-700">{next_reservation.purpose}</p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              <CalendarClock className="mb-2 h-6 w-6 text-slate-400" /> No upcoming bookings
            </div>
          )}
          <Link to="/rooms" className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Reserve a room
          </Link>
        </section>
      </div>

      <section className="card p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Popular in the library</h2>
          <Link to="/books?sort=popular" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">See all <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {popular.map((b) => (
            <Link key={b.id} to={`/books?search=${encodeURIComponent(b.title)}`} className="group">
              <BookCover src={b.cover_url} title={b.title} author={b.author} className="aspect-[2/3] w-full shadow-sm transition group-hover:-translate-y-1 group-hover:shadow-md" />
              <p className="mt-2 line-clamp-1 text-sm font-medium text-slate-900">{b.title}</p>
              <p className="line-clamp-1 text-xs text-slate-500">{b.author}</p>
              <p className={`mt-1 text-xs font-medium ${b.available_copies > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                {b.available_copies > 0 ? `${b.available_copies} available` : 'All checked out'}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
