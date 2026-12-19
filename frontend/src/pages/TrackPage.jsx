import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { complaintApi } from '../api/complaintApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { PriorityBadge } from '../components/PriorityBadge';
import { Spinner } from '../components/Spinner';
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
      <Card title="Track your complaint">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Tracking ID"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder="e.g. SC-2026-000001"
            />
          </div>
          <Button type="submit">Track</Button>
        </form>
      </Card>

      {loading && (
        <div className="flex justify-center py-8 text-navy">
          <Spinner size="lg" />
        </div>
      )}

      {!loading && error && <EmptyState title="Not found" description={error} />}

      {!loading && result && (
        <Card
          title={result.trackingId}
          actions={
            <div className="flex items-center gap-2">
              <PriorityBadge priority={result.priority} />
              <StatusBadge status={result.status} />
            </div>
          }
        >
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">{result.title}</h3>
              <p className="mt-1 text-sm text-slate-600">
                {result.department} · {result.category}
              </p>
            </div>

            <div className="grid gap-3 border-t border-bordergray pt-3 text-sm sm:grid-cols-2">
              <div>
                <span className="text-slate-500">Submitted: </span>
                <span className="text-slate-900">{new Date(result.createdAt).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500">SLA Deadline: </span>
                <span className="text-slate-900">{new Date(result.slaDeadline).toLocaleString()}</span>
              </div>
            </div>

            <div className="border-t border-bordergray pt-4">
              <h4 className="mb-3 text-sm font-semibold text-slate-900">Status history</h4>
              <ul className="space-y-2">
                {result.history?.map((entry, idx) => (
                  <li key={idx} className="rounded border border-bordergray bg-canvas px-3 py-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={entry.newStatus} />
                      <span className="text-xs text-slate-500">
                        {new Date(entry.changedAt).toLocaleString()}
                      </span>
                    </div>
                    {entry.remarks && <p className="mt-1 text-slate-700">{entry.remarks}</p>}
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
