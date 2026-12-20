import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  User,
} from 'lucide-react';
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

const REGISTER_ROLES = [
  { value: 'CITIZEN', label: 'Citizen' },
  { value: 'OFFICER', label: 'Officer' },
  { value: 'STATE_ADMIN', label: 'State Admin' },
];

export function RegisterPage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: 'CITIZEN',
    name: '',
    email: '',
    phone: '',
    stateId: '',
    departmentId: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [states, setStates] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [lookupLoading, setLookupLoading] = useState(true);
  const [lookupError, setLookupError] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchLookups() {
      try {
        const [statesData, departmentsData] = await Promise.all([
          lookupApi.getStates(),
          lookupApi.getDepartments(),
        ]);
        if (active) {
          setStates(statesData || []);
          setDepartments(departmentsData || []);
          setLookupError('');
        }
      } catch (error) {
        if (active) {
          const status = error?.response?.status;
          setLookupError(
            status === 401
              ? 'Reference lists require public access.'
              : 'Unable to load states or departments. Please try again later.'
          );
        }
      } finally {
        if (active) {
          setLookupLoading(false);
        }
      }
    }

    fetchLookups();
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  function handleChange(field) {
    return (e) => {
      const value = e.target.value;
      setForm((prev) => {
        const next = { ...prev, [field]: value };
        if (field === 'role' && value !== 'OFFICER') {
          next.departmentId = '';
        }
        return next;
      });
      if (errors[field] || (field === 'role' && errors.departmentId)) {
        setErrors((prev) => ({
          ...prev,
          [field]: '',
          ...(field === 'role' ? { departmentId: '' } : {}),
        }));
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

    if (form.role === 'OFFICER' && !form.departmentId) {
      nextErrors.departmentId = 'Department is required for Officer';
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
      const result = await authApi.register({
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        stateId: Number(form.stateId),
        departmentId: form.role === 'OFFICER' ? Number(form.departmentId) : undefined,
        password: form.password,
      });

      if (result?.accountStatus === 'PENDING' || form.role !== 'CITIZEN') {
        setPendingConfirmation(true);
      } else {
        toast.success('Registration successful. Please login.');
        navigate('/login');
      }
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

  const stateOptions = states.map((s) => ({ value: String(s.id), label: s.name }));
  const departmentOptions = departments.map((d) => ({ value: String(d.id), label: d.name }));

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <AuthSplitLayout
        title={pendingConfirmation ? 'Request submitted' : 'Create an account'}
        subtitle={
          pendingConfirmation
            ? 'Your staff registration request has been recorded.'
            : 'Register as a citizen, or apply for officer / state admin portal access.'
        }
        footer={
          <p className="text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-navy underline underline-offset-2">
              Login
            </Link>
          </p>
        }
      >
        {pendingConfirmation ? (
          <div className="space-y-5 py-2 text-center sm:text-left">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-slate-900">
                Request submitted. You can log in after approval.
              </h2>
              <p className="text-sm text-slate-600">
                An administrator will review your {form.role === 'OFFICER' ? 'Officer' : 'State Admin'}{' '}
                request for {form.email.trim().toLowerCase()}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/login"
                className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-navy-dark"
              >
                Go to login
              </Link>
              <Link
                to="/"
                className="rounded-md border border-bordergray bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
              >
                Back to home
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Select
              label="Register as"
              icon={Shield}
              value={form.role}
              onChange={handleChange('role')}
              options={REGISTER_ROLES}
              error={errors.role}
            />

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
                placeholder={lookupLoading ? 'Loading states...' : 'Select state'}
                disabled={lookupLoading || Boolean(lookupError)}
                error={errors.stateId || lookupError}
              />
            </div>

            {form.role === 'OFFICER' && (
              <Select
                label="Department"
                icon={Building2}
                value={form.departmentId}
                onChange={handleChange('departmentId')}
                options={departmentOptions}
                placeholder={lookupLoading ? 'Loading departments...' : 'Select department'}
                disabled={lookupLoading || Boolean(lookupError)}
                error={errors.departmentId}
              />
            )}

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
              {form.role === 'CITIZEN' ? 'Register' : 'Submit request'}
            </Button>
          </form>
        )}
      </AuthSplitLayout>
    </div>
  );
}
