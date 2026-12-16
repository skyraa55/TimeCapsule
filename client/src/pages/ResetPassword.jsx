import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Field from '../components/ui/Field';
import Button from '../components/ui/Button';
import { authApi } from '../services/endpoints';
import { useToast } from '../context/ToastContext';
import { validatePassword } from '../utils/validators';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <div role="alert" className="text-center">
        <h1 className="text-xl font-extrabold">This link isn’t valid</h1>
        <p className="mt-2 text-sm text-muted">Request a new password reset link and try again.</p>
        <Link to="/forgot-password" className="mt-5 inline-block text-sm font-semibold text-accent-dark hover:underline">Send a new link</Link>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    const er = validatePassword(password);
    if (er) { setError(er); return; }
    setLoading(true);
    try {
      await authApi.resetPassword({ token, password });
      toast.success('Password updated. Log in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-extrabold">Choose a new password</h1>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Field label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} error={error} hint="At least 8 characters, with a letter and a number." />
        <Button type="submit" loading={loading} className="w-full">Update password</Button>
      </form>
    </>
  );
}
