import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Droplets,
  FileText,
  Route,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  Zap,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { useAuth } from '../hooks/useAuth';
import { getRoleHomePath } from '../utils/roles';

const STEPS = [
  {
    number: '01',
    icon: FileText,
    title: 'Submit Grievance',
    description:
      'Choose the civic category, pin the exact street location on the map, and attach an optional photo.',
  },
  {
    number: '02',
    icon: UserCheck,
    title: 'Department Assignment',
    description:
      'State administration verifies and assigns the complaint to a designated field officer in the department.',
  },
  {
    number: '03',
    icon: CheckCircle2,
    title: 'SLA-Tracked Resolution',
    description:
      'Track field progress by tracking ID, verify resolution, rate the service, or reopen within 7 days.',
  },
];

const DEPARTMENTS = [
  {
    name: 'Water Supply',
    icon: Droplets,
    scope: 'Pipeline leakages, supply disruption, and water contamination complaints.',
  },
  {
    name: 'Roads & Footpaths',
    icon: Route,
    scope: 'Potholes, road surface damage, cave-ins, and broken pedestrian walkways.',
  },
  {
    name: 'Electricity',
    icon: Zap,
    scope: 'Streetlight outages, feeder timer faults, and exposed power line hazards.',
  },
  {
    name: 'Sanitation',
    icon: Trash2,
    scope: 'Garbage collection delays, overflowing community bins, and choked drains.',
  },
];

const ESCALATION_RULES = [
  {
    tier: 'Level 1 Escalation',
    window: '0 to 24 hours overdue',
    detail: 'Flagged in the state escalation queue while keeping the assigned officer active.',
  },
  {
    tier: 'Level 2 Escalation',
    window: 'More than 24 hours overdue',
    detail: 'Elevated priority review by state administration for immediate intervention.',
  },
  {
    tier: 'Level 3 Escalation',
    window: 'More than 72 hours overdue',
    detail: 'Highest escalation tier surfaced to state and central super administrators.',
  },
];

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [trackingId, setTrackingId] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const navigate = useNavigate();

  function handleTrackSubmit(e) {
    e.preventDefault();
    const trimmed = trackingId.trim();
    if (!trimmed) {
      setTrackingError('Enter a valid tracking ID');
      return;
    }
    setTrackingError('');
    navigate(`/track/${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="space-y-10 pb-12">
      <section className="border-b border-navy-dark bg-navy text-white">
        <div className="mx-auto grid max-w-[1280px] items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded border border-navy-light bg-navy-dark px-3 py-1 text-xs font-medium uppercase tracking-wider text-amber-300">
              <span>Citizen Grievance Redressal Desk</span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Report civic issues and track time-bound municipal resolution
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-200">
              An integrated state and municipal grievance portal connecting citizens, department
              officers, and administrators with automated SLA accountability.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated && user ? (
                <Link
                  to={getRoleHomePath(user.role)}
                  className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-dark"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-dark"
                  >
                    <span>Lodge a Complaint</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-md border border-slate-400 bg-navy-dark px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-navy-light"
                  >
                    Citizen / Official Login
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-lg border border-bordergray bg-white p-6 text-slate-900 shadow-sm">
              <div className="mb-4 border-b border-bordergray pb-3">
                <h2 className="text-base font-semibold text-navy">Track Your Complaint</h2>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  Check live status and history without logging in.
                </p>
              </div>

              <form onSubmit={handleTrackSubmit} className="space-y-4">
                <Input
                  label="Complaint Tracking ID"
                  icon={Search}
                  value={trackingId}
                  onChange={(e) => {
                    setTrackingId(e.target.value);
                    if (trackingError) setTrackingError('');
                  }}
                  placeholder="e.g. SC-2026-000001"
                  error={trackingError}
                />
                <Button type="submit" variant="primary" className="w-full">
                  Check Complaint Status
                </Button>
              </form>

              <p className="mt-3 text-xs text-slate-500">
                Format: <span className="font-mono text-slate-700">SC-YYYY-NNNNNN</span> issued at
                the time of submission.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] space-y-10 px-4 sm:px-6">
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Covered Municipal Services</h2>
              <p className="text-[13px] text-slate-500">
                Complaints are automatically routed to the concerned state department.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEPARTMENTS.map((dept) => {
              const Icon = dept.icon;
              return (
                <div
                  key={dept.name}
                  className="rounded-lg border border-bordergray bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-bordergray bg-canvas text-navy">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{dept.name}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">{dept.scope}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">How Redressal Works</h2>
            <p className="text-[13px] text-slate-500">
              Three-stage workflow from citizen registration to verified closure.
            </p>
          </div>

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
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      STEP {step.number}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{step.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-bordergray bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-bordergray px-6 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Clock className="h-[18px] w-[18px] text-accent" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-slate-900">
                Citizen Charter &amp; Automated SLA Escalation
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Priority SLA multipliers: Standard 1.0x · High 0.75x · Critical 0.50x
            </span>
          </div>

          <div className="grid divide-y divide-bordergray md:grid-cols-3 md:divide-x md:divide-y-0">
            {ESCALATION_RULES.map((rule) => (
              <div key={rule.tier} className="p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                  <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />
                  <span>{rule.tier}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">{rule.window}</p>
                <p className="mt-1 text-[13px] text-slate-600">{rule.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
