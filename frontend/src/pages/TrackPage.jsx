import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { PriorityBadge } from '../components/PriorityBadge';
import { SkeletonCard } from '../components/Skeleton';
import { StatusBadge } from '../components/StatusBadge';
import { extractApiErrorMessage } from '../utils/validators';

export function TrackPage() {
  const { trackingId: paramId } = useParams();
  const navigate = useNavigate();

  const [inputId, setInputId] = useState(paramId || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setInputId(paramId || '');
    if (!paramId) {
      setResult(null);
      setError('');
      return;
    }

    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await complaintApi.trackByTrackingId(paramId.trim());
        if (active) {
          setResult(data);
        }
      } catch (err) {
        if (active) {
          setResult(null);
          setError(extractApiErrorMessage(err, 'Complaint not found'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [paramId]);

  function handleSearch(e) {
    e.preventDefault();
    const trimmed = inputId.trim();
    if (!trimmed) return;
    navigate(`/track/${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="space-y-6">
      <Card title="Track your complaint" subtitle="Enter the complaint tracking ID issued at submission.">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Tracking ID"
              icon={Search}
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder="e.g. SC-2026-000001"
            />
          </div>
          <Button type="submit" variant="accent">
            Track
          </Button>
        </form>
      </Card>

      {loading && <SkeletonCard />}

      {!loading && error && <EmptyState icon={Search} title="Complaint not found" text={error} />}

      {!loading && result && (
        <Card
          title={result.trackingId}
          subtitle={`${result.department} · ${result.category}`}
          action={
            <div className="flex items-center gap-2">
              <PriorityBadge priority={result.priority} />
              <StatusBadge status={result.status} />
            </div>
          }
        >
          <div className="space-y-5">
            <h3 className="text-base font-semibold text-slate-900">{result.title}</h3>

            <div className="grid gap-4 rounded-lg border border-bordergray bg-canvas p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-[13px] text-slate-500">Submitted</p>
                <p className="mt-0.5 font-medium text-slate-900">
                  {new Date(result.createdAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[13px] text-slate-500">SLA Deadline</p>
                <p className="mt-0.5 font-medium text-slate-900">
                  {new Date(result.slaDeadline).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="border-t border-bordergray pt-4">
              <h4 className="mb-3 text-sm font-semibold text-slate-900">Status history</h4>
              <ul className="space-y-2.5">
                {result.history?.map((entry, idx) => (
                  <li key={idx} className="rounded-lg border border-bordergray bg-canvas px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={entry.newStatus} />
                      <span className="text-xs text-slate-500">
                        {new Date(entry.changedAt).toLocaleString()}
                      </span>
                    </div>
                    {entry.remarks && <p className="mt-1.5 text-slate-700">{entry.remarks}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
