import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { SkeletonCard } from '../components/Skeleton';
import { SlaChip } from '../components/SlaChip';
import { StatusBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import { formatFullDate } from '../utils/dateUtils';
import { extractApiErrorMessage } from '../utils/validators';

export function TrackPage() {
  const { trackingId: paramId } = useParams();
  const navigate = useNavigate();

  const [inputId, setInputId] = useState(paramId || '');

  useEffect(() => {
    setInputId(paramId || '');
  }, [paramId]);

  const trackQuery = useQuery({
    queryKey: ['public-track', paramId],
    queryFn: () => complaintApi.trackByTrackingId(paramId.trim()),
    enabled: Boolean(paramId?.trim()),
    retry: false,
  });

  function handleSearch(e) {
    e.preventDefault();
    const trimmed = inputId.trim();
    if (!trimmed) return;
    navigate(`/track/${encodeURIComponent(trimmed)}`);
  }

  const result = trackQuery.data;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <Card
        title="Track your complaint"
        subtitle="Enter a tracking ID in the format SC-2026-000123 to view current status."
      >
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Tracking ID"
              icon={Search}
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder="e.g. SC-2026-000123"
            />
          </div>
          <Button type="submit" variant="accent">
            Track
          </Button>
        </form>
      </Card>

      {trackQuery.isLoading && <SkeletonCard />}

      {trackQuery.isError && (
        <EmptyState
          icon={Search}
          title="Complaint not found"
          text={`${extractApiErrorMessage(
            trackQuery.error,
            'No complaint matched that tracking ID.'
          )} Check the format (for example, SC-2026-000123) and try again.`}
        />
      )}

      {!trackQuery.isLoading && !trackQuery.isError && result && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Card
              title={result.trackingId}
              subtitle={`${result.department} Department · ${result.category}`}
              action={
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={result.priority} />
                  <StatusBadge status={result.status} />
                </div>
              }
            >
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">{result.title}</h2>

                <dl className="grid gap-4 rounded-lg border border-bordergray bg-canvas p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-[13px] text-slate-500">Submitted</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      <RelativeTime date={result.createdAt} />
                    </dd>
                    <dd className="text-xs text-slate-500">{formatFullDate(result.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-slate-500">SLA due</dt>
                    <dd className="mt-1">
                      <SlaChip slaDeadline={result.slaDeadline} status={result.status} />
                    </dd>
                    <dd className="mt-1 text-xs text-slate-500">
                      {formatFullDate(result.slaDeadline)}
                    </dd>
                  </div>
                </dl>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-6">
            <Card title="Status timeline" subtitle="Most recent updates shown first">
              <Timeline history={result.history} showChangedBy={false} />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
