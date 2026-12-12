import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Copy, Hash, Mail, MapPin, Printer, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import { Button, TextField } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { STUDENT_ID, formatStudentId } from '../lib/format';
import { EASE } from '../lib/motion';

const flow = ['Request a reset', 'Get a reference number', 'Visit the circulation desk'];

function Flow({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50 px-4 py-5 sm:px-8" aria-label="Reset progress">
      {flow.map((label, i) => {
        const done = i < current, active = i === current;
        return (
          <li key={label} aria-current={active ? 'step' : undefined} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors duration-300
              ${done ? 'bg-emerald-500 text-white' : active ? 'bg-brand-800 text-white' : 'bg-white text-slate-400 ring-1 ring-slate-200'}`}>
              {done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
            </span>
            <span className={`text-xs font-medium sm:text-sm ${active ? 'text-slate-900' : 'text-slate-500'}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

// No email service is configured, so resets finish in person: staff match the reference number to the student's school ID.
export default function ForgotPasswordPage() {
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<{ studentId?: string; email?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ reference: string; at: Date } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!STUDENT_ID.test(studentId)) next.studentId = 'Enter your student ID, e.g. 23-0001';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter the email you registered with';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;
    setLoading(true);
    try {
      const res = await api.requestReset(studentId, email.trim());
      setResult({ reference: res.data!.reference, at: new Date() });
    } catch (err) {
      setFormError(errorMessage(err, 'Could not log your request'));
    } finally {
      setLoading(false);
    }
  };

  const copy = (ref: string) =>
    navigator.clipboard?.writeText(ref).then(() => toast.success('Reference number copied'), () => toast.error('Copy failed. Write the number down instead.'));

  return (
    <AuthShell width="md" below={<>Remembered it? <Link to="/login" className="font-semibold text-white underline-offset-4 hover:underline">Back to log in</Link></>}>
      <div className="overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30">
        <Flow current={result ? 2 : 0} />
        <AnimatePresence mode="wait" initial={false}>
          {!result ? (
            <motion.div key="form" exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.3, ease: EASE }} className="p-6 sm:p-10">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Forgot your password?</h1>
              <p className="mt-2 text-sm text-slate-500 [text-wrap:pretty]">
                Enter your student ID and the email on your account. We will log a reset request and give you a reference number to bring to the circulation desk.
              </p>
              {formError && <div role="alert" className="animate-shake mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>}
              <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Student ID" name="studentId" required inputMode="numeric" autoComplete="username" placeholder="23-0001"
                    icon={<Hash className="h-4 w-4" />} value={studentId} error={errors.studentId} onChange={(e) => setStudentId(formatStudentId(e.target.value))} />
                  <TextField label="Email" name="email" type="email" required autoComplete="email" maxLength={100} placeholder="you@qcu.edu.ph"
                    icon={<Mail className="h-4 w-4" />} value={email} error={errors.email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <Button type="submit" loading={loading} className="w-full py-3 text-base">
                  {!loading && <Send className="h-4 w-4" aria-hidden />} {loading ? 'Logging request…' : 'Request a password reset'}
                </Button>
              </form>
              <p className="mt-6 flex items-start gap-2 text-xs text-slate-500 [text-wrap:pretty]">
                <Clock className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden /> For your security, passwords are reset in person, Monday to Friday from 8:00 AM to 6:00 PM.
              </p>
            </motion.div>
          ) : (
            <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="p-6 sm:p-10">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Request logged</h1>
              <p className="mt-2 text-sm text-slate-500 [text-wrap:pretty]">
                If the student ID and email match an account, the library has your request. Show this slip with your school ID at the circulation desk.
              </p>

              {/* Library slip */}
              <div className="relative mt-8 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/60 p-6 print:border-slate-400">
                <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white" aria-hidden />
                <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white" aria-hidden />
                <div className="flex items-center gap-3">
                  <img src="/qcu-logo.png" alt="" width={40} height={40} className="h-10 w-10" />
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-slate-900">QCU Library · Password reset slip</p>
                    <p className="text-xs text-slate-500">Issued {result.at.toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Reference number</p>
                    <p className="mt-1 font-mono text-3xl font-semibold tracking-wider text-brand-900">{result.reference}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Student ID</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-slate-900">{studentId}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 print:hidden">
                <Button type="button" variant="secondary" onClick={() => copy(result.reference)}><Copy className="h-4 w-4" aria-hidden /> Copy number</Button>
                <Button type="button" variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden /> Print slip</Button>
              </div>

              <ul className="mt-8 space-y-3 text-sm text-slate-600">
                <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden /> Circulation desk, 673 Quirino Highway, San Bartolome, Quezon City</li>
                <li className="flex gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden /> Monday to Friday, 8:00 AM to 6:00 PM</li>
                <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden /><span>Questions? <a className="font-medium text-brand-700 hover:underline" href="mailto:library@qcu.edu.ph">library@qcu.edu.ph</a></span></li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AuthShell>
  );
}
