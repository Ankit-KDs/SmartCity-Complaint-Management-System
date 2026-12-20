import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { Button } from '../components/Button';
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
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!submitting && isAuthenticated && user) {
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
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6">
      <AuthSplitLayout
        title="Login"
        subtitle="Sign in with your registered email and password."
        footer={
          <p className="text-sm text-slate-600">
            New citizen?{' '}
            <Link to="/register" className="font-medium text-navy underline underline-offset-2">
              Register an account
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            icon={Mail}
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            error={errors.email}
          />
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            icon={Lock}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            }}
            error={errors.password}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded p-1 text-slate-400 transition-colors duration-150 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-[18px] w-[18px]" strokeWidth={1.75} />
                )}
              </button>
            }
          />
          <Button type="submit" variant="accent" loading={submitting} className="w-full">
            Login
          </Button>
        </form>
      </AuthSplitLayout>

      {import.meta.env.DEV && (
        <div className="mx-auto max-w-4xl rounded-lg border border-bordergray bg-white p-4 shadow-sm">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <p className="text-[13px] font-semibold text-slate-800">Demo accounts (development only)</p>
            <p className="text-xs text-slate-500">Password: Password@123</p>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_ACCOUNTS.map((account) => (
              <div
                key={account.email}
                className="rounded-md border border-bordergray bg-canvas px-3 py-2 text-xs"
              >
                <div className="font-medium text-slate-700">{account.role}</div>
                <div className="mt-0.5 font-mono text-slate-900">{account.email}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
