import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { useAuth } from '../hooks/useAuth';
import { getRoleHomePath } from '../utils/roles';
import { extractApiErrorMessage, isValidEmail } from '../utils/validators';

const DEMO_ACCOUNTS = [
  { role: 'Citizen', email: 'citizen@demo.com' },
  { role: 'Officer', email: 'officer@demo.com' },
  { role: 'State Admin', email: 'stateadmin@demo.com' },
  { role: 'Super Admin', email: 'superadmin@demo.com' },
];

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (!password) {
      nextErrors.password = 'Password is required';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      toast.success('Signed in');
      navigate(getRoleHomePath(loggedInUser?.role), { replace: true });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Card title="Login">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <Button type="submit" loading={submitting} className="w-full">
            Login
          </Button>
        </form>

        <p className="mt-4 border-t border-bordergray pt-3 text-sm text-slate-600">
          New citizen?{' '}
          <Link to="/register" className="font-medium text-navy underline underline-offset-2">
            Register an account
          </Link>
        </p>
      </Card>

      {import.meta.env.DEV && (
        <div className="rounded-md border border-bordergray bg-white p-4 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">Demo accounts (development only)</p>
          <ul className="mt-2 space-y-1">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email} className="flex justify-between gap-2">
                <span>{account.role}</span>
                <span className="font-mono text-slate-900">{account.email}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-slate-600">Password: Password@123</p>
        </div>
      )}
    </div>
  );
}
