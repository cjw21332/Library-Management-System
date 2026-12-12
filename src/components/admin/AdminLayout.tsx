import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, BookCopy, CalendarRange, KeyRound, LayoutGrid, LogOut, Menu, Users, X, type LucideIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { admin } from '../../lib/adminApi';
import { openStatus } from '../../lib/hours';

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: boolean };
const groups: { label: string; items: NavItem[] }[] = [
  { label: 'Desk', items: [
    { to: '/admin', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/admin/circulation', label: 'Circulation', icon: ArrowLeftRight },
    { to: '/admin/rooms', label: 'Room bookings', icon: CalendarRange },
  ] },
  { label: 'Records', items: [
    { to: '/admin/catalog', label: 'Catalog', icon: BookCopy },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/resets', label: 'Reset requests', icon: KeyRound, badge: true },
  ] },
];
const titles: Record<string, string> = {
  '/admin': 'Overview', '/admin/circulation': 'Circulation', '/admin/rooms': 'Room bookings',
  '/admin/catalog': 'Catalog', '/admin/students': 'Students', '/admin/resets': 'Reset requests',
};

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  const status = openStatus();
  return (
    <div className="hidden items-center gap-3 text-sm text-slate-500 md:flex">
      <span className="tabular-nums">{now.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })} · {now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}</span>
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${status.open ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${status.open ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden />{status.open ? 'Library open' : 'Library closed'}
      </span>
    </div>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    setOpen(false);
    document.title = `${titles[pathname] ?? 'Staff'} · QCU Library staff`;
    admin.resets().then((r) => setPending((r.data ?? []).filter((x) => x.status === 'pending').length)).catch(() => {});
  }, [pathname]);

  const signOut = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/admin/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-3">
          <img src="/qcu-logo.png" alt="" width={36} height={36} className="h-9 w-9" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">QCU Library</p>
            <p className="text-xs font-medium text-crimson-500">Staff console</p>
          </div>
        </div>
        <button className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Staff">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wide text-slate-400">{g.label}</p>
            <ul className="space-y-0.5">
              {g.items.map(({ to, label, icon: Icon, end, badge }) => (
                <li key={to}>
                  <NavLink to={to} end={end} className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-300 ${isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                    <Icon className="h-4 w-4" aria-hidden />
                    <span className="flex-1">{label}</span>
                    {badge && pending > 0 && <span className="rounded-full bg-crimson-500 px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${pending} pending`}>{pending}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-2xl bg-slate-50 p-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-800 text-xs font-semibold text-white">
            {user ? `${user.first_name[0]}${user.last_name[0]}` : ''}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium text-slate-900">{user?.first_name} {user?.last_name}</p>
            <p className="truncate text-xs text-slate-500">Staff · {user?.student_id}</p>
          </div>
          <button onClick={signOut} className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-slate-900" aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100/70">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-slate-200 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-8">
          <button onClick={() => setOpen(true)} className="-ml-1 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <h1 className="flex-1 text-base font-semibold text-slate-900">{titles[pathname] ?? 'Staff'}</h1>
          <Clock />
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
