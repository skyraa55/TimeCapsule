import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Field from '../components/ui/Field';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { validateEmail } from '../utils/validators';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: '', form: '' })); };

  const submit = async (e) => {
    e.preventDefault();
    const er = { email: validateEmail(form.email), password: form.password ? '' : 'Enter your password' };
    if (er.email || er.password) { setErrors(er); return; }
    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from || '/app', { replace: true });
    } catch (err) {
      setErrors({ form: err.status === 429 ? err.message : err.message || 'Could not log in' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-extrabold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Log in to pick up where you left off.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
        {errors.form && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{errors.form}</p>}
        <Button type="submit" loading={loading} className="w-full">Log in</Button>
      </form>
      <div className="mt-5 flex items-center justify-between text-sm">
        <Link to="/forgot-password" className="font-semibold text-accent-dark hover:underline">Forgot password?</Link>
        <p className="text-muted">New here? <Link to="/register" className="font-semibold text-accent-dark hover:underline">Create an account</Link></p>
      </div>
    </>
  );
}
