import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Input } from '../components/Input';

const STEPS = [
  {
    number: '1',
    title: 'Register a complaint',
    description: 'Select the issue category, enter the street address, and attach a photo if available.',
  },
  {
    number: '2',
    title: 'Department assignment',
    description: 'Your state administration routes the complaint to an officer in the concerned department.',
  },
  {
    number: '3',
    title: 'Track resolution',
    description: 'Follow status updates and SLA timelines anytime using your tracking ID.',
  },
];

export function LandingPage() {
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
      <section className="rounded-md border border-bordergray bg-white p-6 sm:p-8">
        <div className="max-w-2xl space-y-5">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
              Report and track civic issues
            </h1>
            <p className="text-sm text-slate-700 sm:text-base">
              Submit municipal complaints for water, roads, electricity, or sanitation and monitor resolution progress.
            </p>
          </div>

          <form onSubmit={handleTrackSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Track by Tracking ID"
                value={trackingId}
                onChange={(e) => {
                  setTrackingId(e.target.value);
                  if (trackingError) setTrackingError('');
                }}
                placeholder="e.g. SC-2026-000001"
                error={trackingError}
              />
            </div>
            <Button type="submit" variant="primary" className="sm:mb-0.5">
              Track your complaint
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-3 border-t border-bordergray pt-4">
            <Link
              to="/register"
              className="rounded border border-navy bg-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-dark"
            >
              Register a complaint
            </Link>
            <Link
              to="/login"
              className="rounded border border-bordergray bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-canvas"
            >
              Login
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">How it works</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.number} className="rounded-md border border-bordergray bg-white p-5">
              <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded border border-navy bg-navy text-xs font-semibold text-white">
                {step.number}
              </div>
              <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
