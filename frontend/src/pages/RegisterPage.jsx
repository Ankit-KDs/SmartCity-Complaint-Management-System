import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, MapPin, Phone, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import { lookupApi } from '../api/lookupApi';
import { AuthSplitLayout } from '../components/AuthSplitLayout';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { useAuth } from '../hooks/useAuth';
import { getRoleHomePath } from '../utils/roles';
import {
  extractApiErrorMessage,
  extractFieldErrors,
  isValidEmail,
  isValidPassword,
  isValidPhone,
} from '../utils/validators';

export function RegisterPage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    stateId: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [states, setStates] = useState([]);
  const [statesLoading, setStatesLoading] = useState(true);
  const [statesError, setStatesError] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchStates() {
      try {
        const data = await lookupApi.getStates();
        if (active) {
          setStates(data || []);
          setStatesError('');
        }
      } catch (error) {
        if (active) {
          const status = error?.response?.status;
          setStatesError(
            status === 401
              ? 'States list requires public access on GET /api/states.'
              : 'Unable to load states. Please try again later.'
          );
        }
      } finally {
        if (active) {
          setStatesLoading(false);
        }
      }
    }

    fetchStates();
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  function handleChange(field) {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: '' }));
      }
    };
  }

  function validate() {
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Name is required';
    } else if (form.name.trim().length > 100) {
      nextErrors.name = 'Name must not exceed 100 characters';
    }

    if (!isValidEmail(form.email)) {
      nextErrors.email = 'Invalid email format';
    }

    if (!isValidPhone(form.phone)) {
      nextErrors.phone = 'Phone must be 10 digits';
    }

    if (!form.stateId) {
      nextErrors.stateId = 'State is required';
    }

    if (!isValidPassword(form.password)) {
      nextErrors.password = 'Password must be at least 8 characters with a letter and a number';
    }

    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    return nextErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await authApi.register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        stateId: Number(form.stateId),
        password: form.password,
      });
      toast.success('Registration successful. Please login.');
      navigate('/login');
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      toast.error(extractApiErrorMessage(error, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  }

  const stateOptions = states.map((s) => ({ value: s.id, label: s.name }));

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <AuthSplitLayout
      title="Register as a citizen"
      subtitle="Create your account to file and monitor municipal complaints."
      footer={
        <p className="text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-navy underline underline-offset-2">
            Login
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Full name"
          type="text"
          icon={User}
          autoComplete="name"
          value={form.name}
          onChange={handleChange('name')}
          error={errors.name}
        />
        <Input
          label="Email address"
          type="email"
          icon={Mail}
          autoComplete="email"
          value={form.email}
          onChange={handleChange('email')}
          error={errors.email}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone number (10 digits)"
            type="tel"
            icon={Phone}
            autoComplete="tel"
            value={form.phone}
            onChange={handleChange('phone')}
            error={errors.phone}
          />
          <Select
            label="State"
            icon={MapPin}
            value={form.stateId}
            onChange={handleChange('stateId')}
            options={stateOptions}
            placeholder={statesLoading ? 'Loading states...' : 'Select state'}
            disabled={statesLoading || Boolean(statesError)}
            error={errors.stateId || statesError}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            icon={Lock}
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange('password')}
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
          <Input
            label="Confirm password"
            type={showConfirmPassword ? 'text' : 'password'}
            icon={Lock}
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            error={errors.confirmPassword}
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="rounded p-1 text-slate-400 transition-colors duration-150 hover:text-slate-700"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-[18px] w-[18px]" strokeWidth={1.75} />
                )}
              </button>
            }
          />
        </div>
        <Button type="submit" variant="accent" loading={submitting} className="w-full">
          Register
        </Button>
      </form>
      </AuthSplitLayout>
    </div>
  );
}
