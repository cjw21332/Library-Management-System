import { Dialog, Transition } from '@headlessui/react';
import { Fragment, forwardRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { BookOpen, Eye, EyeOff, Loader2, X } from 'lucide-react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-brand-800 text-white hover:bg-brand-900 shadow-sm',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
};

export function Button({ variant = 'primary', loading, className, children, disabled, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx('inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100', variants[variant], className)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string; icon?: ReactNode };

export const TextField = forwardRef<HTMLInputElement, FieldProps>(function TextField({ label, error, hint, icon, id, className, ...rest }, ref) {
  const fieldId = id || rest.name;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label} {rest.required && <span className="text-red-500" aria-hidden>*</span>}
      </label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>}
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={!!error}
          aria-describedby={error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined}
          className={cx('field', icon ? 'pl-10' : undefined, error && 'field-error')}
          {...rest}
        />
      </div>
      {error ? (
        <p id={`${fieldId}-err`} className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
});

export function PasswordField(props: Omit<FieldProps, 'type'>) {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const detectCaps = (e: React.KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.('CapsLock') ?? false);
  return (
    <div className="relative">
      <TextField {...props} type={show ? 'text' : 'password'} onKeyUp={detectCaps} onKeyDown={detectCaps} onBlur={() => setCaps(false)}
        hint={caps && !props.error ? 'Caps Lock is on' : props.hint} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-[30px] rounded-lg p-1.5 text-slate-400 hover:text-slate-700"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function Modal({ open, onClose, title, children, size = 'md' }:
  { open: boolean; onClose: () => void; title: string; children: ReactNode; size?: 'md' | 'lg' }) {
  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
        <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm" aria-hidden />
        </Transition.Child>
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-4 sm:items-center">
            <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0 translate-y-4 sm:scale-95" enterTo="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0 sm:scale-95">
              <Dialog.Panel className={cx('w-full rounded-2xl bg-white p-6 shadow-2xl', size === 'lg' ? 'max-w-2xl' : 'max-w-md')}>
                <div className="mb-4 flex items-start justify-between gap-4">
                  <Dialog.Title className="text-lg font-semibold text-slate-900">{title}</Dialog.Title>
                  <button onClick={onClose} className="-m-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {children}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}

const tones = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  blue: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};
export function Badge({ tone = 'slate', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone])}>{children}</span>;
}

// Deterministic colour per title so missing covers still look intentional.
const coverHues = ['from-brand-700 to-brand-900', 'from-emerald-700 to-emerald-900', 'from-rose-700 to-rose-900', 'from-amber-600 to-amber-800', 'from-violet-700 to-violet-900', 'from-cyan-700 to-cyan-900'];
export function BookCover({ src, title, author, className, compact }: { src: string | null; title: string; author?: string; className?: string; compact?: boolean }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>(src ? 'loading' : 'failed');
  const hue = coverHues[[...title].reduce((a, c) => a + c.charCodeAt(0), 0) % coverHues.length];
  return (
    <div className={cx('relative overflow-hidden rounded-lg bg-slate-200', className)}>
      {/* Generated cover shows while the real one loads, and stays if it is missing. */}
      <div className={cx('flex h-full w-full flex-col justify-between bg-gradient-to-br text-white', compact ? 'p-0' : 'p-3', hue)} aria-hidden={state === 'loaded'}>
        <BookOpen className={cx('opacity-70', compact ? 'm-auto h-3.5 w-3.5' : 'h-4 w-4')} aria-hidden />
        {!compact && (
          <div>
            <p className="line-clamp-3 font-display text-sm font-semibold leading-tight">{title}</p>
            {author && <p className="mt-1 line-clamp-1 text-[10px] opacity-75">{author}</p>}
          </div>
        )}
      </div>
      {state !== 'failed' && (
        <img src={src!} alt={`Cover of ${title}`} loading="lazy"
          onError={() => setState('failed')}
          onLoad={(e) => setState(e.currentTarget.naturalWidth < 5 ? 'failed' : 'loaded')}
          className={cx('absolute inset-0 h-full w-full object-cover transition-opacity duration-300', state === 'loaded' ? 'opacity-100' : 'opacity-0')} />
      )}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500" role="status">
      <Loader2 className="h-8 w-8 animate-spin text-brand-700" aria-hidden />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 rounded-2xl bg-brand-50 p-4 text-brand-700">{icon}</div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-slate-500">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <p className="text-sm font-medium text-red-700">{message}</p>
      <Button variant="secondary" className="mt-4" onClick={onRetry}>Try again</Button>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, tone = 'primary', loading, onConfirm, onClose }:
  { open: boolean; title: string; body: ReactNode; confirmLabel: string; tone?: 'primary' | 'danger'; loading?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="text-sm text-slate-600">{body}</div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant={tone} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
