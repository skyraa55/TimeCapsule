import { useMemo, useState } from 'react';
import Field from '../components/ui/Field';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi } from '../services/endpoints';
import { TOKEN_KEY } from '../services/api';
import { browserTimezone } from '../utils/date';
import { fieldErrorsFromApi, validateName, validatePassword } from '../utils/validators';

function Section({ title, description, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const zones = useMemo(() => {
    const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
    return [...new Set(['UTC', browserTimezone(), user.preferences?.timezone, ...all].filter(Boolean))];
  }, [user.preferences?.timezone]);

  const [form, setForm] = useState({
    name: user.name,
    timezone: user.preferences?.timezone || 'UTC',
    dailyRediscovery: user.preferences?.dailyRediscovery ?? true,
    defaultReminderTime: user.preferences?.defaultReminderTime || '09:00',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); setErrors((er) => ({ ...er, [k]: '' })); };

  const submit = async (e) => {
    e.preventDefault();
    const nameError = validateName(form.name);
    if (nameError) { setErrors({ name: nameError }); return; }
    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        name: form.name.trim(),
        preferences: { timezone: form.timezone, dailyRediscovery: form.dailyRediscovery, defaultReminderTime: form.defaultReminderTime },
      });
      setUser(res.data.user);
      toast.success('Settings saved');
    } catch (err) {
      const fe = fieldErrorsFromApi(err);
      setErrors({ name: fe.name, timezone: fe['preferences.timezone'], defaultReminderTime: fe['preferences.defaultReminderTime'] });
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
      <Field label="Email" value={user.email} readOnly disabled hint="Your email can’t be changed yet." />
      <Field as="select" label="Timezone" value={form.timezone} onChange={set('timezone')} error={errors.timezone} hint="Dates are stored in UTC and shown in this timezone. Your “today” follows it too.">
        {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
      </Field>
      <Field label="Default reminder time" type="time" value={form.defaultReminderTime} onChange={set('defaultReminderTime')} error={errors.defaultReminderTime} hint="Used when you schedule a reminder without picking a time." />
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={form.dailyRediscovery} onChange={set('dailyRediscovery')} className="mt-0.5 h-4 w-4 rounded border-line accent-accent" />
        <span><span className="font-semibold">Daily rediscovery</span><span className="block text-muted">Show older items on your overview each day.</span></span>
      </label>
      <Button type="submit" loading={saving}>Save changes</Button>
    </form>
  );
}

function PasswordForm() {
  const { setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: '' })); };

  const submit = async (e) => {
    e.preventDefault();
    const er = { currentPassword: form.currentPassword ? '' : 'Enter your current password', newPassword: validatePassword(form.newPassword) };
    if (er.currentPassword || er.newPassword) { setErrors(er); return; }
    setSaving(true);
    try {
      const res = await authApi.changePassword(form);
      localStorage.setItem(TOKEN_KEY, res.data.token); // other devices are signed out; this one stays in
      setUser(res.data.user);
      setForm({ currentPassword: '', newPassword: '' });
      toast.success('Password changed. Other devices were signed out.');
    } catch (err) {
      setErrors(err.status === 400 && /current/i.test(err.message) ? { currentPassword: err.message } : { newPassword: fieldErrorsFromApi(err).newPassword || err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} />
      <Field label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} error={errors.newPassword} hint="At least 8 characters, with a letter and a number." />
      <Button type="submit" variant="secondary" loading={saving}>Change password</Button>
    </form>
  );
}

export default function Settings() {
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Settings</h1>
      <Section title="Profile and preferences"><ProfileForm /></Section>
      <Section title="Password" description="Changing your password signs you out on other devices."><PasswordForm /></Section>
    </div>
  );
}
