import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Hash, LogIn } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import { Button, PasswordField, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';
import { STUDENT_ID, formatStudentId } from '../lib/format';

const REMEMBER_KEY = 'qcu-remember-id';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const [studentId, setStudentId] = useState(() => localStorage.getItem(REMEMBER_KEY) ?? '');
  const [remember, setRemember] = useState(() => !!localStorage.getItem(REMEMBER_KEY));
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ studentId?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!STUDENT_ID.test(studentId)) next.studentId = 'Enter your student ID, e.g. 23-0001';
    if (!password) next.password = 'Enter your password';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await api.login(studentId, password);
      // Only the student ID is remembered, never the password.
      if (remember) localStorage.setItem(REMEMBER_KEY, studentId);
      else localStorage.removeItem(REMEMBER_KEY);
      setUser(res.data!.user);
      toast.success(`Welcome back, ${res.data!.user.first_name}`);
      navigate(res.data!.user.role === 'admin' ? '/admin' : (location.state as { from?: string })?.from || '/dashboard', { replace: true });
    } catch (err) {
      setFormError(errorMessage(err, 'Login failed'));
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell below={<>New to the portal? <Link to="/register" className="font-semibold text-white underline-offset-4 hover:underline">Create your library account</Link></>}>
      <div className="rounded-3xl bg-white p-6 shadow-2xl shadow-black/30 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <img src="/qcu-logo.png" alt="Quezon City University seal" width={80} height={80} className="h-20 w-20" />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900">Log in to QCU Library</h1>
          <p className="mt-2 text-sm text-slate-500 [text-wrap:pretty]">Use your student ID to manage your loans and study room bookings.</p>
        </div>

        {formError && (
          <div role="alert" className="animate-shake mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>
        )}

        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          <TextField
            label="Student ID" name="studentId" required autoComplete="username" inputMode="numeric" placeholder="23-0001"
            icon={<Hash className="h-4 w-4" />} value={studentId} error={errors.studentId}
            onChange={(e) => setStudentId(formatStudentId(e.target.value))}
          />
          <PasswordField label="Password" name="password" required autoComplete="current-password" value={password}
            error={errors.password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex items-center justify-between gap-4">
            <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500" />
              Remember my student ID
            </label>
            <Link to="/forgot-password" className="text-sm font-medium text-brand-700 hover:underline">Forgot password?</Link>
          </div>
          <Button type="submit" loading={loading} className="w-full py-3 text-base">
            {!loading && <LogIn className="h-4 w-4" aria-hidden />} {loading ? 'Logging in…' : 'Log in'}
          </Button>
        </form>

        <p className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-500 [text-wrap:pretty]">
          Five wrong passwords lock the account for 15 minutes. Having trouble? Visit the circulation desk or email{' '}
          <a href="mailto:library@qcu.edu.ph" className="font-medium text-brand-700 hover:underline">library@qcu.edu.ph</a>.
        </p>
      </div>
    </AuthShell>
  );
}
