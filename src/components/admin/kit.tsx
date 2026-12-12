import type { ReactNode } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Panel({ title, subtitle, action, children, className, bodyClass }:
  { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cx('rounded-2xl border border-slate-200 bg-white', className)}>
      <header className="flex items-start justify-between gap-4 px-5 pb-3 pt-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </header>
      <div className={bodyClass ?? 'px-5 pb-5'}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, note, tone = 'slate', icon }:
  { label: string; value: ReactNode; note?: ReactNode; tone?: 'slate' | 'red' | 'amber' | 'blue' | 'green' | 'violet'; icon: ReactNode }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-700',
    blue: 'bg-brand-50 text-brand-700', green: 'bg-emerald-50 text-emerald-700', violet: 'bg-violet-50 text-violet-700',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <span className={cx('grid h-7 w-7 place-items-center rounded-lg', tones[tone])}>{icon}</span>
        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</p>
      {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cx('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-300',
            value === o.value ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>
          {o.label}
          {o.count !== undefined && <span className={cx('rounded-md px-1.5 text-xs tabular-nums', value === o.value ? 'bg-white/20' : 'bg-slate-100 text-slate-500')}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} maxLength={100}
      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 sm:w-72" />
  );
}

export const th = 'px-4 py-2.5 text-left text-xs font-medium text-slate-500';
export const td = 'px-4 py-3 align-middle';

export function TableShell({ children, empty, loading }: { children: ReactNode; empty?: ReactNode; loading?: boolean }) {
  return (
    <div className={cx('overflow-hidden rounded-2xl border border-slate-200 bg-white transition-opacity duration-300', loading && 'opacity-60')}>
      <div className="overflow-x-auto">{children}</div>
      {empty}
    </div>
  );
}

export function SkeletonRows({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4" aria-busy>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-10 rounded-lg" />)}
    </div>
  );
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <p className="px-6 py-14 text-center text-sm text-slate-500">{children}</p>;
}
