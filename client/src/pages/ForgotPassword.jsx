import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import Field from '../components/ui/Field';
import Button from '../components/ui/Button';
import { authApi } from '../services/endpoints';
import { validateEmail } from '../utils/validators';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const er = validateEmail(email);
    if (er) { setError(er); return; }
    setLoading(true);
    try {
      await authApi.forgotPassword({ email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-success-soft text-success"><MailCheck aria-hidden size={22} /></div>
        <h1 className="text-xl font-extrabold">Check your email</h1>
        <p className="mt-2 text-sm text-muted">If an account exists for {email.trim()}, we’ve sent a link to reset the password. It expires in 30 minutes.</p>
        <Link to="/login" className="mt-5 inline-block text-sm font-semibold text-accent-dark hover:underline">Back to log in</Link>
      </div>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-extrabold">Reset your password</h1>
      <p className="mt-1 text-sm text-muted">Enter your email and we’ll send you a reset link.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} error={error} />
        <Button type="submit" loading={loading} className="w-full">Send reset link</Button>
      </form>
      <p className="mt-5 text-center text-sm"><Link to="/login" className="font-semibold text-accent-dark hover:underline">Back to log in</Link></p>
    </>
  );
}
