import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { SkeletonCard } from '../components/Skeleton';
import { StatusBadge } from '../components/StatusBadge';
import { formatFullDate, formatSlaRemaining } from '../utils/dateUtils';
import { extractApiErrorMessage } from '../utils/validators';

export function ComplaintDetailPage() {
  const { id } = useParams();

  const detailQuery = useQuery({
    queryKey: ['complaint-detail', id],
    queryFn: () => complaintApi.getComplaintById(id),
    enabled: Boolean(id),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <EmptyState
        title="Unable to load complaint"
        text={extractApiErrorMessage(detailQuery.error, 'Complaint details could not be loaded.')}
        action={
          <Link
            to="/citizen"
            className="inline-block rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-dark"
          >
            Back to dashboard
          </Link>
        }
      />
    );
  }

  const c = detailQuery.data;
  const sla = formatSlaRemaining(c.slaDeadline, c.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title={c.trackingId}
        subtitle={`${c.department} · ${c.category} · ${c.state}`}
        actions={
          <Link
            to="/citizen"
            className="inline-flex items-center gap-2 rounded-md border border-bordergray bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to overview</span>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card
            title={c.title}
            action={
              <div className="flex items-center gap-2">
                <PriorityBadge priority={c.priority} />
                <StatusBadge status={c.status} />
              </div>
            }
          >
            <div className="space-y-4 text-sm text-slate-700">
              <p className="whitespace-pre-line">{c.description}</p>
              <div className="flex items-start gap-2 rounded-lg border border-bordergray bg-canvas p-3 text-[13px]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} />
                <span>{c.address}</span>
              </div>
            </div>
          </Card>

          <Card title="Status history" bodyClassName="p-0">
            <ul className="divide-y divide-bordergray">
              {c.history?.map((entry, idx) => (
                <li key={idx} className="px-6 py-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <StatusBadge status={entry.newStatus} />
                      <span className="text-[13px] text-slate-500">
                        by <strong className="font-medium text-slate-800">{entry.changedBy || 'System'}</strong>
                      </span>
                    </div>
                    <RelativeTime date={entry.changedAt} className="text-xs text-slate-500" />
                  </div>
                  {entry.remarks && <p className="mt-2 text-slate-700">{entry.remarks}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div>
          <Card title="Summary">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3 border-b border-bordergray pb-2">
                <dt className="text-slate-500">Assigned officer</dt>
                <dd className="font-medium text-slate-900">{c.assignedOfficerName || 'Pending'}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-bordergray pb-2">
                <dt className="text-slate-500">SLA status</dt>
                <dd className={sla.overdue ? 'font-medium text-red-600' : 'font-medium text-slate-900'}>
                  {sla.text}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-bordergray pb-2">
                <dt className="text-slate-500">SLA deadline</dt>
                <dd className="text-slate-900">{formatFullDate(c.slaDeadline)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-bordergray pb-2">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="text-slate-900">
                  <RelativeTime date={c.createdAt} />
                </dd>
              </div>
              {c.escalated && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Escalation</dt>
                  <dd className="font-medium text-red-600">Level {c.escalationLevel}</dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
