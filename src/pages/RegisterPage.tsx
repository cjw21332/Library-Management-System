import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Hash, Mail, Pencil, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import { Button, PasswordField, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';
import { STUDENT_ID, formatStudentId } from '../lib/format';
import { EASE } from '../lib/motion';

const NAME = /^[\p{L} .'-]+$/u;
type Form = { firstName: string; middleName: string; lastName: string; studentId: string; email: string; password: string; confirm: string; agree: boolean };
type Errors = Partial<Record<keyof Form, string>>;
const empty: Form = { firstName: '', middleName: '', lastName: '', studentId: '', email: '', password: '', confirm: '', agree: false };

const steps = [
  { title: 'About you', hint: 'Your name and student ID' },
  { title: 'Account', hint: 'Email and password' },
  { title: 'Review', hint: 'Check and confirm' },
];

const rules = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'A letter', test: (p: string) => /[A-Za-z]/.test(p) },
  { label: 'A number', test: (p: string) => /\d/.test(p) },
];

function validate(step: number, f: Form): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!f.firstName.trim()) e.firstName = 'Enter your first name';
    else if (!NAME.test(f.firstName.trim())) e.firstName = 'Use letters only';
    if (f.middleName.trim() && !NAME.test(f.middleName.trim())) e.middleName = 'Use letters only';
    if (!f.lastName.trim()) e.lastName = 'Enter your last name';
    else if (!NAME.test(f.lastName.trim())) e.lastName = 'Use letters only';
    if (!STUDENT_ID.test(f.studentId)) e.studentId = 'Use the format 23-0001';
  }
  if (step === 1) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
    if (!rules.every((r) => r.test(f.password)) || f.password.length > 72) e.password = 'Your password needs every item below';
    if (!f.confirm) e.confirm = 'Type your password again';
    else if (f.confirm !== f.password) e.confirm = 'Passwords do not match';
  }
  if (step === 2 && !f.agree) e.agree = 'Please confirm to continue';
  return e;
}

function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex gap-2 sm:flex-col sm:gap-1" aria-label="Sign up progress">
      {steps.map((s, i) => {
        const done = i < current, active = i === current;
        return (
          <li key={s.title} aria-current={active ? 'step' : undefined} className="flex flex-1 items-center gap-3 sm:rounded-xl sm:px-3 sm:py-3">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors duration-300
              ${done ? 'bg-emerald-500 text-white' : active ? 'bg-gold-400 text-brand-950' : 'bg-white/10 text-brand-200'}`}>
              {done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
            </span>
            <span className="hidden sm:block">
              <span className={`block text-sm font-medium ${active || done ? 'text-white' : 'text-brand-200'}`}>{s.title}</span>
              <span className="block text-xs text-brand-300">{s.hint}</span>
            </span>
            {i < steps.length - 1 && <span className={`h-0.5 flex-1 rounded-full sm:hidden ${done ? 'bg-emerald-500' : 'bg-white/15'}`} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [form, setForm] = useState<Form>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = k === 'agree' ? e.target.checked : k === 'studentId' ? formatStudentId(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    setFormError(null);
    // Move focus to the new step so keyboard and screen reader users land in the right place.
    setTimeout(() => panel.current?.querySelector<HTMLElement>('input, button')?.focus(), 350);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate(step, form);
    setErrors(er);
    if (Object.keys(er).length) return;
    if (step < 2) return go(step + 1);

    setLoading(true);
    setFormError(null);
    try {
      const res = await api.register({
        studentId: form.studentId, email: form.email.trim(), password: form.password,
        firstName: form.firstName.trim(), middleName: form.middleName.trim() || undefined, lastName: form.lastName.trim(),
      });
      setUser(res.data!.user);
      toast.success('Account created. Welcome to the QCU Library.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = errorMessage(err, 'Registration failed');
      // Send the student back to the step that holds the problem field.
      if (/student id/i.test(msg)) { go(0); setErrors({ studentId: msg }); }
      else if (/email/i.test(msg)) { go(1); setErrors({ email: msg }); }
      else if (/password/i.test(msg)) { go(1); setErrors({ password: msg }); }
      else if (/name/i.test(msg)) { go(0); setFormError(msg); }
      else setFormError(msg);
    } finally {
      setLoading(false);
    }
  };

  const passed = rules.filter((r) => r.test(form.password)).length;

  return (
    <AuthShell width="lg" below={<>Already have an account? <Link to="/login" className="font-semibold text-white underline-offset-4 hover:underline">Log in</Link></>}>
      <div className="grid overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30 sm:grid-cols-[240px_1fr]">
        <aside className="bg-brand-900 p-5 sm:p-6">
          <div className="hidden items-center gap-3 sm:flex">
            <UserPlus className="h-5 w-5 text-gold-400" aria-hidden />
            <p className="text-sm font-semibold text-white">Create your account</p>
          </div>
          <div className="sm:mt-6"><Stepper current={step} /></div>
          <p className="mt-8 hidden text-xs text-brand-200 sm:block [text-wrap:pretty]">You can borrow up to 3 books for 14 days each as soon as your account is ready.</p>
        </aside>

        <div className="p-6 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-wide text-crimson-500">Step {step + 1} of 3</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {['Tell us about yourself', 'Set up your sign in', 'Review your details'][step]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {['Use your name as it appears on your school ID.', 'You will log in with your student ID and this password.', 'Make sure everything is correct before creating your account.'][step]}
          </p>

          {formError && <div role="alert" className="animate-shake mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>}

          <form onSubmit={submit} noValidate className="mt-6">
            <div ref={panel} className="min-h-[300px]">
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div key={step} custom={dir}
                  initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }}
                  transition={{ duration: 0.3, ease: EASE }} className="space-y-4">
                  {step === 0 && (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <TextField label="First name" name="firstName" required autoComplete="given-name" maxLength={50} value={form.firstName} onChange={set('firstName')} error={errors.firstName} />
                        <TextField label="Last name" name="lastName" required autoComplete="family-name" maxLength={50} value={form.lastName} onChange={set('lastName')} error={errors.lastName} />
                      </div>
                      <TextField label="Middle name" name="middleName" autoComplete="additional-name" maxLength={50} hint="Optional" value={form.middleName} onChange={set('middleName')} error={errors.middleName} />
                      <TextField label="Student ID" name="studentId" required inputMode="numeric" placeholder="23-0001" icon={<Hash className="h-4 w-4" />}
                        hint="Printed on your QCU school ID" value={form.studentId} onChange={set('studentId')} error={errors.studentId} />
                    </>
                  )}
                  {step === 1 && (
                    <>
                      <TextField label="Email" name="email" type="email" required autoComplete="email" maxLength={100} placeholder="you@qcu.edu.ph"
                        icon={<Mail className="h-4 w-4" />} value={form.email} onChange={set('email')} error={errors.email} />
                      <div>
                        <PasswordField label="Password" name="password" required autoComplete="new-password" maxLength={72} value={form.password} onChange={set('password')} error={errors.password} />
                        <div className="mt-3 flex gap-1.5" aria-hidden>
                          {[0, 1, 2].map((i) => (
                            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < passed ? ['bg-red-400', 'bg-amber-400', 'bg-emerald-500'][passed - 1] : 'bg-slate-200'}`} />
                          ))}
                        </div>
                        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
                          {rules.map((r) => {
                            const ok = r.test(form.password);
                            return (
                              <li key={r.label} className={`flex items-center gap-1 text-xs transition-colors duration-300 ${ok ? 'text-emerald-600' : 'text-slate-400'}`}>
                                <Check className="h-3 w-3" aria-hidden /> {r.label}<span className="sr-only">{ok ? ' (met)' : ' (not met)'}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      <PasswordField label="Confirm password" name="confirm" required autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <div className="rounded-2xl border border-slate-200 p-4">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-semibold text-slate-900">About you</h2>
                          <button type="button" onClick={() => go(0)} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                        </div>
                        <dl className="mt-1 divide-y divide-slate-100">
                          <ReviewRow label="Name" value={[form.firstName, form.middleName, form.lastName].map((s) => s.trim()).filter(Boolean).join(' ')} />
                          <ReviewRow label="Student ID" value={form.studentId} />
                        </dl>
                      </div>
                      <div className="rounded-2xl border border-slate-200 p-4">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-semibold text-slate-900">Account</h2>
                          <button type="button" onClick={() => go(1)} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                        </div>
                        <dl className="mt-1 divide-y divide-slate-100">
                          <ReviewRow label="Email" value={form.email.trim()} />
                          <ReviewRow label="Password" value={'•'.repeat(Math.min(form.password.length, 12))} />
                        </dl>
                      </div>
                      <label className={`flex cursor-pointer gap-3 rounded-2xl border p-4 text-sm ${errors.agree ? 'border-red-300 bg-red-50' : 'border-slate-200'}`}>
                        <input type="checkbox" checked={form.agree} onChange={set('agree')} aria-invalid={!!errors.agree}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-700 focus:ring-brand-500" />
                        <span className="text-slate-600 [text-wrap:pretty]">
                          I am a current QCU student, these details are mine, and I agree to the library rules: 14 day loans, up to 3 books, borrowing paused while a book is overdue.
                          {errors.agree && <span className="mt-1 block font-medium text-red-600">{errors.agree}</span>}
                        </span>
                      </label>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-6">
              {step > 0 ? (
                <Button type="button" variant="ghost" onClick={() => go(step - 1)} disabled={loading}><ArrowLeft className="h-4 w-4" aria-hidden /> Back</Button>
              ) : <span />}
              <Button type="submit" loading={loading} className="px-5">
                {step < 2 ? <>Continue <ArrowRight className="h-4 w-4" aria-hidden /></> : loading ? 'Creating account…' : 'Create my account'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AuthShell>
  );
}
