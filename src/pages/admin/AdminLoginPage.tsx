import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Hash, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthShell from '../../components/AuthShell';
import { Button, PasswordField, TextField } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, errorMessage } from '../../lib/api';
import { STUDENT_ID, formatStudentId } from '../../lib/format';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [staffId, setStaffId] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ staffId?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!STUDENT_ID.test(staffId)) next.staffId = 'Enter your staff ID, e.g. 00-0001';
    if (!password) next.password = 'Enter your password';
    setErrors(next); setFormError(null);
    if (Object.keys(next).length) return;
    setLoading(true);
    try {
      const res = await api.login(staffId, password);
      if (res.data!.user.role !== 'admin') {
        await api.logout(); // a student account must not stay signed in from the staff door
        setFormError('This is a student account. Use the student log in page instead.');
        return;
      }
      setUser(res.data!.user);
      toast.success(`Signed in as ${res.data!.user.first_name} ${res.data!.user.last_name}`);
      navigate('/admin', { replace: true });
    } catch (err) {
      setFormError(errorMessage(err, 'Sign in failed'));
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell below={<>Not library staff? <Link to="/login" className="font-semibold text-white underline-offset-4 hover:underline">Student log in</Link></>}>
      <div className="overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30">
        <div className="flex items-center gap-3 bg-slate-900 px-6 py-4 sm:px-10">
          <ShieldCheck className="h-5 w-5 text-gold-400" aria-hidden />
          <p className="text-sm font-medium text-white">Restricted to QCU Library staff</p>
        </div>
        <div className="p-6 sm:p-10">
          <div className="flex items-center gap-4">
            <img src="/qcu-logo.png" alt="Quezon City University seal" width={56} height={56} className="h-14 w-14" />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Staff console</h1>
              <p className="text-sm text-slate-500">Sign in to manage circulation, the catalog and rooms.</p>
            </div>
          </div>
          {formError && <div role="alert" className="animate-shake mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>}
          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <TextField label="Staff ID" name="staffId" required autoComplete="username" inputMode="numeric" placeholder="00-0001"
              icon={<Hash className="h-4 w-4" />} value={staffId} error={errors.staffId} onChange={(e) => setStaffId(formatStudentId(e.target.value))} />
            <PasswordField label="Password" name="password" required autoComplete="current-password" value={password} error={errors.password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit" loading={loading} className="w-full bg-slate-900 py-3 text-base hover:bg-slate-800">{loading ? 'Signing in…' : 'Sign in to the console'}</Button>
          </form>
          <p className="mt-6 text-center text-xs text-slate-500">Every staff action is tied to your account. Sign out when you leave the desk.</p>
        </div>
      </div>
    </AuthShell>
  );
}
