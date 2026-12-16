import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Field from '../components/ui/Field';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { fieldErrorsFromApi, hasErrors, validateEmail, validateName, validatePassword } from '../utils/validators';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: '', form: '' })); };

  const submit = async (e) => {
    e.preventDefault();
    const er = { name: validateName(form.name), email: validateEmail(form.email), password: validatePassword(form.password) };
    if (hasErrors(er)) { setErrors(er); return; }
    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/app', { replace: true });
    } catch (err) {
      const fieldErrors = fieldErrorsFromApi(err);
      setErrors(err.status === 409 ? { email: err.message } : { ...fieldErrors, form: Object.keys(fieldErrors).length ? '' : err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-extrabold">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Start a library that remembers for you.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Field label="Name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters, with a letter and a number." />
        {errors.form && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{errors.form}</p>}
        <Button type="submit" loading={loading} className="w-full">Create account</Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">Already have an account? <Link to="/login" className="font-semibold text-accent-dark hover:underline">Log in</Link></p>
    </>
  );
}
