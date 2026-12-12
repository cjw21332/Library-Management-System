import { useEffect, useState } from 'react';
import { KeyRound, Phone, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, ErrorState, PageHeader, PasswordField, Spinner, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';
import { fmtDate, fullName } from '../lib/format';
import { useLoad } from '../lib/useLoad';

const NAME = /^[\p{L} .'-]+$/u;
const PHONE = /^(09\d{9}|\+639\d{9})$/;
const courses = ['BS Information Technology', 'BS Computer Science', 'BS Information Systems', 'BS Accountancy', 'BS Entrepreneurship',
  'BS Industrial Engineering', 'BS Electronics Engineering', 'BS Education', 'BA Communication', 'Other'];

type Form = { first_name: string; middle_name: string; last_name: string; course: string; year_level: string; contact_number: string };

function PasswordCard() {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<typeof f>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Partial<typeof f> = {};
    if (!f.current) er.current = 'Enter your current password';
    if (f.next.length < 8 || !/[A-Za-z]/.test(f.next) || !/\d/.test(f.next)) er.next = 'At least 8 characters with a letter and a number';
    if (f.confirm !== f.next) er.confirm = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      await api.changePassword(f.current, f.next);
      toast.success('Password changed');
      setF({ current: '', next: '', confirm: '' });
    } catch (err) {
      const msg = errorMessage(err);
      if (msg.toLowerCase().includes('current')) setErrors({ current: msg });
      else toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <div className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-brand-700" /><h2 className="font-semibold">Change password</h2></div>
      <PasswordField label="Current password" name="current" required autoComplete="current-password" value={f.current} error={errors.current} onChange={(e) => setF({ ...f, current: e.target.value })} />
      <PasswordField label="New password" name="next" required autoComplete="new-password" maxLength={72} value={f.next} error={errors.next} hint="8+ characters, with a letter and a number" onChange={(e) => setF({ ...f, next: e.target.value })} />
      <PasswordField label="Confirm new password" name="confirm" required autoComplete="new-password" value={f.confirm} error={errors.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
      <Button type="submit" variant="secondary" loading={saving} className="w-full">Update password</Button>
    </form>
  );
}

export default function UserProfilePage() {
  const { setUser } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.profile(), []);
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Partial<Form>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    const u = data.user;
    setForm({ first_name: u.first_name, middle_name: u.middle_name ?? '', last_name: u.last_name, course: u.course ?? '',
      year_level: u.year_level ? String(u.year_level) : '', contact_number: u.contact_number ?? '' });
  }, [data]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !data || !form) return <Spinner />;
  const u = data.user;
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Partial<Form> = {};
    if (!form.first_name.trim() || !NAME.test(form.first_name.trim())) er.first_name = 'Enter a valid first name';
    if (form.middle_name.trim() && !NAME.test(form.middle_name.trim())) er.middle_name = 'Letters only';
    if (!form.last_name.trim() || !NAME.test(form.last_name.trim())) er.last_name = 'Enter a valid last name';
    const phone = form.contact_number.replace(/[\s-]/g, '');
    if (phone && !PHONE.test(phone)) er.contact_number = 'Use a PH mobile number, e.g. 09171234567';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      const res = await api.updateProfile({
        first_name: form.first_name.trim(), middle_name: form.middle_name.trim() || null, last_name: form.last_name.trim(),
        course: form.course || null, year_level: form.year_level ? Number(form.year_level) : null, contact_number: phone || null,
      });
      setUser(res.data!.user);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="My profile" description="Keep your details up to date so the library can reach you." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand-800 text-xl font-bold text-gold-400">{u.first_name[0]}{u.last_name[0]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold text-slate-900">{fullName(u)}</p>
              <p className="text-sm text-slate-500">{u.student_id} · {u.email}</p>
              <p className="text-xs text-slate-400">Member since {fmtDate(u.created_at)}</p>
            </div>
            <dl className="grid grid-cols-3 gap-4 text-center">
              {[['On loan', data.stats.active_loans], ['Returned', data.stats.returned], ['Total', data.stats.total_borrowed]].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="text-xl font-bold text-slate-900">{v}</dd></div>
              ))}
            </dl>
          </div>

          <form onSubmit={save} className="card space-y-5 p-6" noValidate>
            <h2 className="font-semibold">Personal details</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="First name" name="first_name" required maxLength={50} value={form.first_name} onChange={set('first_name')} error={errors.first_name} />
              <TextField label="Middle name" name="middle_name" maxLength={50} value={form.middle_name} onChange={set('middle_name')} error={errors.middle_name} />
              <TextField label="Last name" name="last_name" required maxLength={50} value={form.last_name} onChange={set('last_name')} error={errors.last_name} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Student ID" name="student_id" value={u.student_id} disabled hint="Contact the library to change this" />
              <TextField label="Email" name="email" value={u.email} disabled />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Course
                <select className="field mt-1.5" value={form.course} onChange={set('course')}>
                  <option value="">Select your course</option>
                  {[...new Set([...courses, form.course].filter(Boolean))].map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Year level
                <select className="field mt-1.5" value={form.year_level} onChange={set('year_level')}>
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{['1st', '2nd', '3rd', '4th', '5th'][y - 1]} year</option>)}
                </select>
              </label>
            </div>
            <TextField label="Mobile number" name="contact_number" type="tel" inputMode="tel" maxLength={16} placeholder="09171234567"
              icon={<Phone className="h-4 w-4" />} value={form.contact_number} onChange={set('contact_number')} error={errors.contact_number} />
            <div className="flex justify-end">
              <Button type="submit" loading={saving}><Save className="h-4 w-4" /> Save changes</Button>
            </div>
          </form>
        </div>
        <div><PasswordCard /></div>
      </div>
    </div>
  );
}
