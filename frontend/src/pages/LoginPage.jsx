import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Clock, Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { useAuth } from '../hooks/useAuth';
import { getRoleHomePath } from '../utils/roles';
import { extractApiErrorMessage, isValidEmail } from '../utils/validators';

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [accountNotice, setAccountNotice] = useState(null);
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
    setAccountNotice(null);
    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      toast.success('Signed in');
      navigate(getRoleHomePath(loggedInUser?.role), { replace: true });
    } catch (error) {
      if (error?.response?.status === 403) {
        const message = extractApiErrorMessage(error, 'Account access is restricted');
        const isPending = message.toLowerCase().includes('awaiting approval');
        setAccountNotice({
          type: isPending ? 'pending' : 'rejected',
          message,
        });
      } else {
        toast.error(extractApiErrorMessage(error, 'Invalid email or password'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <AuthSplitLayout
        title="Login"
        subtitle="Sign in with your registered email and password."
        footer={
          <p className="text-sm text-slate-600">
            Need an account?{' '}
            <Link to="/register" className="font-medium text-navy underline underline-offset-2">
              Register an account
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {accountNotice && (
            <div
              role="status"
              className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${
                accountNotice.type === 'pending'
                  ? 'border-sky-200 bg-sky-50 text-sky-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {accountNotice.type === 'pending' ? (
                <Clock className="mt-0.5 h-[18px] w-[18px] shrink-0 text-sky-700" strokeWidth={1.75} />
              ) : (
                <Info className="mt-0.5 h-[18px] w-[18px] shrink-0 text-amber-700" strokeWidth={1.75} />
              )}
              <div>
                <p className="font-semibold">
                  {accountNotice.type === 'pending'
                    ? 'Account awaiting approval'
                    : 'Registration rejected'}
                </p>
                <p className="mt-0.5 text-[13px]">{accountNotice.message}</p>
              </div>
            </div>
          )}

          <Input
            label="Email address"
            type="email"
            icon={Mail}
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              if (accountNotice) setAccountNotice(null);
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
              if (accountNotice) setAccountNotice(null);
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
    </div>
  );
}
