import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, FileText, Search, UserCheck } from 'lucide-react';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { useAuth } from '../hooks/useAuth';
import { getRoleHomePath } from '../utils/roles';

const STEPS = [
  {
    number: '01',
    icon: FileText,
    title: 'Register a complaint',
    description: 'Select the issue category, enter the street address, and attach a photo if available.',
  },
  {
    number: '02',
    icon: UserCheck,
    title: 'Department assignment',
    description: 'Your state administration assigns the complaint to an officer in the concerned department.',
  },
  {
    number: '03',
    icon: CheckCircle2,
    title: 'Track resolution',
    description: 'Follow status transitions and SLA deadlines anytime using your tracking ID.',
  },
];

const DEPARTMENTS = ['Water', 'Roads', 'Electricity', 'Sanitation'];

function CitySkylineIllustration() {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full max-w-md"
      aria-hidden="true"
    >
      <rect x="16" y="220" width="388" height="2" fill="#0F2A4A" />
      <rect x="34" y="226" width="32" height="2" rx="1" fill="#D97706" />
      <rect x="86" y="226" width="44" height="2" rx="1" fill="#CBD5E1" />
      <rect x="150" y="226" width="48" height="2" rx="1" fill="#D97706" />
      <rect x="218" y="226" width="44" height="2" rx="1" fill="#CBD5E1" />
      <rect x="282" y="226" width="36" height="2" rx="1" fill="#D97706" />
      <rect x="338" y="226" width="40" height="2" rx="1" fill="#CBD5E1" />

      <rect x="36" y="128" width="54" height="92" rx="2" stroke="#0F2A4A" strokeWidth="2" fill="#FFFFFF" />
      <line x1="48" y1="144" x2="78" y2="144" stroke="#94A3B8" strokeWidth="2" />
      <line x1="48" y1="160" x2="78" y2="160" stroke="#94A3B8" strokeWidth="2" />
      <line x1="48" y1="176" x2="78" y2="176" stroke="#94A3B8" strokeWidth="2" />
      <rect x="56" y="196" width="14" height="24" stroke="#0F2A4A" strokeWidth="2" />

      <rect x="104" y="88" width="66" height="132" rx="2" stroke="#0F2A4A" strokeWidth="2" fill="#F8FAFC" />
      <rect x="118" y="104" width="12" height="12" stroke="#193C66" strokeWidth="1.75" />
      <rect x="144" y="104" width="12" height="12" stroke="#193C66" strokeWidth="1.75" />
      <rect x="118" y="128" width="12" height="12" stroke="#193C66" strokeWidth="1.75" />
      <rect x="144" y="128" width="12" height="12" stroke="#D97706" strokeWidth="1.75" />
      <rect x="118" y="152" width="12" height="12" stroke="#193C66" strokeWidth="1.75" />
      <rect x="144" y="152" width="12" height="12" stroke="#193C66" strokeWidth="1.75" />
      <rect x="128" y="192" width="18" height="28" stroke="#0F2A4A" strokeWidth="2" />

      <path d="M188 106L230 82L272 106V220H188V106Z" stroke="#0F2A4A" strokeWidth="2" fill="#FFFFFF" />
      <line x1="230" y1="54" x2="230" y2="82" stroke="#D97706" strokeWidth="2" />
      <circle cx="230" cy="48" r="5" stroke="#D97706" strokeWidth="2" />
      <rect x="206" y="120" width="12" height="32" rx="1" stroke="#193C66" strokeWidth="1.75" />
      <rect x="224" y="120" width="12" height="32" rx="1" stroke="#193C66" strokeWidth="1.75" />
      <rect x="242" y="120" width="12" height="32" rx="1" stroke="#193C66" strokeWidth="1.75" />
      <rect x="216" y="182" width="28" height="38" stroke="#0F2A4A" strokeWidth="2" />
      <line x1="198" y1="168" x2="262" y2="168" stroke="#D97706" strokeWidth="2" />

      <rect x="288" y="114" width="58" height="106" rx="2" stroke="#0F2A4A" strokeWidth="2" fill="#F8FAFC" />
      <line x1="300" y1="132" x2="334" y2="132" stroke="#94A3B8" strokeWidth="2" />
      <line x1="300" y1="148" x2="334" y2="148" stroke="#94A3B8" strokeWidth="2" />
      <line x1="300" y1="164" x2="334" y2="164" stroke="#94A3B8" strokeWidth="2" />
      <line x1="300" y1="180" x2="334" y2="180" stroke="#94A3B8" strokeWidth="2" />

      <line x1="368" y1="142" x2="368" y2="220" stroke="#0F2A4A" strokeWidth="2" />
      <path d="M368 142H386" stroke="#0F2A4A" strokeWidth="2" />
      <circle cx="386" cy="147" r="4" fill="#D97706" />

      <circle cx="76" cy="64" r="14" stroke="#D97706" strokeWidth="2" />
      <line x1="42" y1="64" x2="54" y2="64" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="316" y1="74" x2="364" y2="74" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="330" y1="84" x2="376" y2="84" stroke="#CBD5E1" strokeWidth="2" />
    </svg>
  );
}

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [trackingId, setTrackingId] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const navigate = useNavigate();

  function handleTrackSubmit(e) {
    e.preventDefault();
    const trimmed = trackingId.trim();
    if (!trimmed) {
      setTrackingError('Enter a tracking ID');
      return;
    }
    setTrackingError('');
    navigate(`/track/${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="space-y-10">
      <section className="rounded-lg border border-bordergray bg-white p-6 shadow-sm sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Municipal Grievance Redressal
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                Report and track civic issues
              </h1>
              <p className="max-w-xl text-sm text-slate-600">
                Submit complaints for water, roads, electricity, or sanitation and follow their
                status through assigned department resolution.
              </p>
            </div>

            <form onSubmit={handleTrackSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Track by Tracking ID"
                  icon={Search}
                  value={trackingId}
                  onChange={(e) => {
                    setTrackingId(e.target.value);
                    if (trackingError) setTrackingError('');
                  }}
                  placeholder="e.g. SC-2026-000001"
                  error={trackingError}
                />
              </div>
              <Button type="submit" variant="accent" size="lg" className="sm:mb-0.5">
                Track complaint
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-3 border-t border-bordergray pt-5">
              {isAuthenticated && user ? (
                <Link
                  to={getRoleHomePath(user.role)}
                  className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-navy-dark"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="rounded-md bg-navy px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-navy-dark"
                  >
                    Register a complaint
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-md border border-bordergray bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50"
                  >
                    Login
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <CitySkylineIllustration />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">How it works</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="rounded-lg border border-bordergray bg-white p-6 shadow-sm"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-bordergray bg-canvas text-navy">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </div>
                  <span className="text-xs font-semibold text-slate-400">{step.number}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{step.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-bordergray bg-white px-6 py-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[13px] font-medium text-slate-500">Covered municipal departments</span>
          <div className="flex flex-wrap items-center gap-2">
            {DEPARTMENTS.map((dept) => (
              <span
                key={dept}
                className="rounded-md border border-bordergray bg-canvas px-3 py-1 text-[13px] font-medium text-slate-700"
              >
                {dept}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
